"""
TaqwaLens Vision Service — Anti-Hallucination & Truthful Optical Pipeline
Strict separation of concerns:
1. Validates that image is a genuine food packaging label (rejects people, rooms, objects, blur).
2. Performs faithful OCR extraction without hallucinating ingredients or guessing religious verdicts.
3. Automatically falls back from Groq Qwen Vision to Gemini Vision.
"""

import base64
import io
import json
import logging
import os
import re
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx
from dotenv import load_dotenv
from PIL import Image

# Load root .env
load_dotenv()

logger = logging.getLogger("taqwalens.vision")

GROQ_VISION_MODEL = "qwen/qwen3.8-27b"
GEMINI_CANDIDATE_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"]
DEFAULT_INVALID_LABEL_MSG = (
    "No ingredient list detected. Please upload a clear photo of the ingredient panel instead of the front of the package."
)

VISION_SYSTEM_PROMPT = """You are TaqwaLens Vision AI, a rigorous, objective optical OCR scanner for food packaging labels.

FIRST, evaluate: Does this image contain a readable food packaging label, ingredient list, nutrition panel, or visible E-numbers/chemical additives?
- If the image depicts a human face, clothing, shoe, room, scenery, pet, animal, blank screen, solid color, random non-food object, front-of-pack logo only with no ingredients, or is completely unreadable/blurry:
  Return strictly:
  {
    "is_valid_label": false,
    "error_message": "No ingredient list detected. Please upload a clear photo of the ingredient panel instead of the front of the package.",
    "product_name": null,
    "brand": null,
    "ingredients": [],
    "detected_certifications": []
  }

- If the image DOES contain a readable food packaging label or ingredient list:
  Extract:
  1. "is_valid_label": true
  2. "error_message": null
  3. "product_name": Extracted product name from packaging (or null if unstated)
  4. "brand": Extracted brand/manufacturer name (or null)
  5. "ingredients": An array of raw ingredient strings exactly as listed on the label. Break down compound ingredients into discrete items. Keep E-numbers and codes intact (e.g. "Emulsifier (E471)", "Carmine (E120)", "Wheat Flour").
  6. "detected_certifications": An array of recognized Halal certifying logos or text (e.g. "JAKIM", "MUI", "IFANCA", "HMC", "SANHA", "BPJPH", "Halal Correct", "Halal").

CRITICAL GROUND-TRUTH RULES:
- DO NOT invent, hallucinate, or guess ingredients that are not visible in the image.
- DO NOT assess or output any Halal/Haram/Mushbooh verdicts. Your sole responsibility is faithful OCR extraction of the raw text and visual badges.
- Return ONLY valid JSON matching the schema above with no markdown fences, no conversational filler, and no commentary.
"""


def _sanitize_error(err: Any) -> str:
    """Redact API keys from URLs or exception messages before logging."""
    return re.sub(r"([?&]key=)[^&\s]+", r"\1REDACTED", str(err))


def preprocess_image(image_bytes: bytes, max_dim: int = 1024, quality: int = 85) -> Tuple[bytes, int, int]:
    """
    Auto-resizes and optimizes packaging images to max dimensions (1024x1024)
    preserving aspect ratio. Converts non-RGB images to standard RGB.
    Returns (optimized_jpeg_bytes, width, height).
    """
    image = Image.open(io.BytesIO(image_bytes))

    # Convert modes like RGBA, CMYK, P to standard RGB
    if image.mode in ("RGBA", "LA", "P"):
        rgb_image = Image.new("RGB", image.size, (255, 255, 255))
        if image.mode == "P":
            image = image.convert("RGBA")
        rgb_image.paste(image, mask=image.split()[3] if len(image.split()) == 4 else None)
        image = rgb_image
    elif image.mode != "RGB":
        image = image.convert("RGB")

    orig_w, orig_h = image.size
    scaling_factor = min(max_dim / max(orig_w, orig_h), 1.0)

    if scaling_factor < 1.0:
        new_w = int(orig_w * scaling_factor)
        new_h = int(orig_h * scaling_factor)
        image = image.resize((new_w, new_h), Image.Resampling.LANCZOS)
    else:
        new_w, new_h = orig_w, orig_h

    output_buffer = io.BytesIO()
    image.save(output_buffer, format="JPEG", quality=quality, optimize=True)
    return output_buffer.getvalue(), new_w, new_h


def _clean_json_output(raw_text: Optional[str]) -> dict:
    """Extract valid JSON dict from raw LLM output, handling markdown blocks or extra prose."""
    if not raw_text or not raw_text.strip():
        raise ValueError("Vision model returned an empty response.")

    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
        text = text.strip()

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", text)
        if not match:
            raise
        parsed = json.loads(match.group(0))

    if not isinstance(parsed, dict):
        raise ValueError(f"Expected JSON object from vision model, got {type(parsed).__name__}.")
    return parsed


def _normalize_vision_payload(data: Any) -> Dict[str, Any]:
    """
    Guarantee a safe, schema-consistent dictionary even when LLM keys are missing
    or malformed, ensuring non-food/front-pack photos cleanly trigger HTTP 422.
    """
    if not isinstance(data, dict):
        return {
            "is_valid_label": False,
            "error_message": DEFAULT_INVALID_LABEL_MSG,
            "product_name": None,
            "brand": None,
            "ingredients": [],
            "detected_certifications": [],
        }

    raw_ingredients = data.get("ingredients")
    clean_ingredients: List[str] = []
    if isinstance(raw_ingredients, list):
        for item in raw_ingredients:
            if isinstance(item, str) and item.strip():
                clean_ingredients.append(item.strip())
            elif isinstance(item, dict):
                val = item.get("name") or item.get("raw_text") or item.get("text")
                if isinstance(val, str) and val.strip():
                    clean_ingredients.append(val.strip())
    elif isinstance(raw_ingredients, str) and raw_ingredients.strip():
        clean_ingredients = [
            part.strip(" .;")
            for part in re.split(r"[,;\n]", raw_ingredients)
            if part.strip(" .;")
        ]

    raw_certs = data.get("detected_certifications")
    clean_certs: List[str] = []
    if isinstance(raw_certs, list):
        clean_certs = [str(c).strip() for c in raw_certs if str(c).strip()]

    raw_product = data.get("product_name")
    product_name = str(raw_product).strip() if isinstance(raw_product, str) and raw_product.strip() else None

    raw_brand = data.get("brand")
    brand = str(raw_brand).strip() if isinstance(raw_brand, str) and raw_brand.strip() else None

    explicit_valid = data.get("is_valid_label")
    is_valid = bool(clean_ingredients) if explicit_valid is None else (bool(explicit_valid) and bool(clean_ingredients))

    raw_err = data.get("error_message")
    error_message = (
        str(raw_err).strip()
        if isinstance(raw_err, str) and raw_err.strip()
        else (None if is_valid else DEFAULT_INVALID_LABEL_MSG)
    )

    return {
        "is_valid_label": is_valid,
        "error_message": error_message,
        "product_name": product_name,
        "brand": brand,
        "ingredients": clean_ingredients,
        "detected_certifications": clean_certs,
    }


async def call_groq_vision(image_bytes: bytes) -> dict:
    """Invoke Groq Vision (qwen/qwen3.8-27b) with base64 image."""
    from groq import AsyncGroq

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key or "your_groq_api_key_here" in api_key:
        raise ValueError("GROQ_API_KEY is not configured.")

    client = AsyncGroq(api_key=api_key, timeout=25.0)
    base64_encoded = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:image/jpeg;base64,{base64_encoded}"

    response = await client.chat.completions.create(
        model=GROQ_VISION_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": VISION_SYSTEM_PROMPT},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            }
        ],
        temperature=0.1,
        max_tokens=1024,
        response_format={"type": "json_object"},
    )
    content = response.choices[0].message.content if response.choices else None
    return _normalize_vision_payload(_clean_json_output(content))


async def call_gemini_vision(image_bytes: bytes) -> Tuple[dict, str]:
    """Fallback: Invoke Gemini Vision using google-genai SDK or REST."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or "your_gemini_api_key_here" in api_key:
        raise ValueError("GEMINI_API_KEY is not configured.")

    last_sdk_err: Optional[str] = None

    for model_name in GEMINI_CANDIDATE_MODELS:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=[
                    types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
                    VISION_SYSTEM_PROMPT,
                ],
                config=types.GenerateContentConfig(
                    temperature=0.1,
                    response_mime_type="application/json",
                ),
            )
            cleaned = _normalize_vision_payload(_clean_json_output(getattr(response, "text", None)))
            return cleaned, model_name
        except Exception as e:
            last_sdk_err = _sanitize_error(e)
            logger.warning(f"Gemini SDK call failed for {model_name}: {last_sdk_err}")

    # REST fallback across active candidate models with explicit error/timeout handling
    b64_img = base64.b64encode(image_bytes).decode("utf-8")
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": VISION_SYSTEM_PROMPT},
                    {"inline_data": {"mime_type": "image/jpeg", "data": b64_img}},
                ]
            }
        ],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    }

    last_rest_err: Optional[str] = None
    async with httpx.AsyncClient(timeout=25.0) as http_client:
        for model_name in GEMINI_CANDIDATE_MODELS:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
            try:
                res = await http_client.post(url, json=payload)
                if res.status_code != 200:
                    body_snippet = res.text[:300].replace("\n", " ")
                    last_rest_err = f"HTTP {res.status_code} for {model_name}: {body_snippet}"
                    logger.warning(f"Gemini REST call failed: {last_rest_err}")
                    continue

                data = res.json()
                candidates = data.get("candidates") or []
                if not candidates:
                    prompt_feedback = data.get("promptFeedback")
                    last_rest_err = f"Empty candidates for {model_name} (feedback: {prompt_feedback})"
                    logger.warning(f"Gemini REST returned no candidates: {last_rest_err}")
                    continue

                parts = (candidates[0].get("content") or {}).get("parts") or []
                raw_text = next((p.get("text") for p in parts if isinstance(p, dict) and p.get("text")), None)
                if not raw_text:
                    finish_reason = candidates[0].get("finishReason")
                    last_rest_err = f"No text parts for {model_name} (finishReason: {finish_reason})"
                    logger.warning(f"Gemini REST response had no text: {last_rest_err}")
                    continue

                cleaned = _normalize_vision_payload(_clean_json_output(raw_text))
                return cleaned, f"{model_name}-rest"
            except httpx.TimeoutException as timeout_err:
                last_rest_err = f"Timeout after 25s for {model_name}: {_sanitize_error(timeout_err)}"
                logger.warning(f"Gemini REST timeout: {last_rest_err}")
            except Exception as rest_err:
                last_rest_err = _sanitize_error(rest_err)
                logger.warning(f"Gemini REST error for {model_name}: {last_rest_err}")

    logger.error(
        f"All Gemini vision attempts failed. SDK error: {last_sdk_err} | REST error: {last_rest_err}"
    )
    raise RuntimeError(
        f"All Gemini vision candidate models failed (SDK: {last_sdk_err}; REST: {last_rest_err})"
    )


async def extract_packaging_data(raw_image_bytes: bytes) -> Tuple[dict, dict]:
    """
    Main vision pipeline:
    1. Preprocesses & compresses image to max 1024x1024.
    2. Runs Groq Vision (qwen/qwen3.8-27b).
    3. Seamlessly falls back to Gemini Vision on rate limits, timeouts, or errors.
    Returns: (parsed_data, telemetry_metadata)
    """
    start_time = time.time()
    compressed_bytes, width, height = preprocess_image(raw_image_bytes)

    model_used = GROQ_VISION_MODEL
    fallback_triggered = False
    result_data: Optional[Dict[str, Any]] = None

    # Attempt Primary Engine: Groq Vision
    try:
        logger.info(f"Calling primary vision engine: {GROQ_VISION_MODEL}...")
        result_data = await call_groq_vision(compressed_bytes)
    except Exception as groq_err:
        groq_msg = _sanitize_error(groq_err)
        logger.warning(f"Groq Vision failed ({groq_msg}). Falling back to Gemini Vision...")
        fallback_triggered = True
        try:
            result_data, model_used = await call_gemini_vision(compressed_bytes)
        except Exception as gemini_err:
            gemini_msg = _sanitize_error(gemini_err)
            logger.error(
                f"Both Groq Vision and Gemini fallback failed. Groq error: {groq_msg} | Gemini error: {gemini_msg}"
            )
            raise RuntimeError(
                f"Both Groq Vision and Gemini fallback failed. (Groq: {groq_msg}; Gemini: {gemini_msg})"
            )

    normalized_data = _normalize_vision_payload(result_data)
    latency_ms = int((time.time() - start_time) * 1000)

    metadata = {
        "model_used": model_used,
        "processing_time_ms": latency_ms,
        "image_width": width,
        "image_height": height,
        "groq_fallback_triggered": fallback_triggered,
    }

    return normalized_data, metadata
