"""
TaqwaLens Vision Service — Low-Latency Anti-Hallucination Optical Pipeline
Strict separation of concerns:
1. Validates that image is a genuine food packaging label (rejects people, rooms, objects, blur).
2. Performs faithful OCR extraction without hallucinating ingredients or guessing religious verdicts.
3. Calls fast Gemini Vision ("gemini-3.5-flash-lite", 10s timeout) first, falling back to
   "gemini-3.8-flash" (10s timeout) and Groq "qwen/qwen3.8-27b" (10s timeout).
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

GEMINI_PRIMARY_MODEL = "gemini-3.5-flash-lite"
GEMINI_FALLBACK_MODEL = "gemini-3.8-flash"
GEMINI_CANDIDATE_MODELS = [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL]
GROQ_VISION_MODEL = "qwen/qwen3.8-27b"
VISION_TIMEOUT_SECONDS = 10.0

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


def preprocess_image(image_bytes: bytes, max_dim: int = 1024, quality: int = 80) -> Tuple[bytes, int, int]:
    """
    Auto-resizes and optimizes packaging images to max dimensions (1024x1024)
    preserving aspect ratio. Converts non-RGB images to standard RGB.
    Returns (optimized_jpeg_bytes, width, height).
    """
    image = Image.open(io.BytesIO(image_bytes))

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


async def _call_gemini_rest(
    http_client: httpx.AsyncClient,
    model_name: str,
    b64_img: str,
    api_key: str,
) -> dict:
    """Invoke a single Gemini Vision REST request under the client's strict 10s timeout."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": VISION_SYSTEM_PROMPT},
                    {"inline_data": {"mime_type": "image/jpeg", "data": b64_img}},
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "maxOutputTokens": 1024,
            "responseMimeType": "application/json",
        },
    }

    res = await http_client.post(url, json=payload)
    if res.status_code != 200:
        body_snippet = res.text[:300].replace("\n", " ")
        raise RuntimeError(f"HTTP {res.status_code} for {model_name}: {body_snippet}")

    data = res.json()
    candidates = data.get("candidates") or []
    if not candidates:
        prompt_feedback = data.get("promptFeedback")
        raise RuntimeError(f"Empty candidates for {model_name} (feedback: {prompt_feedback})")

    parts = (candidates[0].get("content") or {}).get("parts") or []
    raw_text = next((p.get("text") for p in parts if isinstance(p, dict) and p.get("text")), None)
    if not raw_text:
        finish_reason = candidates[0].get("finishReason")
        raise RuntimeError(f"No text parts for {model_name} (finishReason: {finish_reason})")

    return _normalize_vision_payload(_clean_json_output(raw_text))


async def call_gemini_vision(image_bytes: bytes) -> Tuple[dict, str]:
    """Try fast Gemini Vision models directly via REST with a strict 10s timeout per call."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or "your_gemini_api_key_here" in api_key:
        raise ValueError("GEMINI_API_KEY is not configured.")

    b64_img = base64.b64encode(image_bytes).decode("utf-8")
    errors: List[str] = []

    async with httpx.AsyncClient(timeout=VISION_TIMEOUT_SECONDS) as http_client:
        for model_name in GEMINI_CANDIDATE_MODELS:
            try:
                logger.info(f"Calling Gemini Vision model: {model_name} (timeout={VISION_TIMEOUT_SECONDS}s)...")
                cleaned = await _call_gemini_rest(http_client, model_name, b64_img, api_key)
                return cleaned, model_name
            except httpx.TimeoutException as timeout_err:
                msg = f"{model_name} timed out after {VISION_TIMEOUT_SECONDS}s ({_sanitize_error(timeout_err)})"
                errors.append(msg)
                logger.warning(f"Gemini Vision timeout: {msg}")
            except Exception as err:
                msg = f"{model_name}: {_sanitize_error(err)}"
                errors.append(msg)
                logger.warning(f"Gemini Vision failed: {msg}")

    raise RuntimeError(" | ".join(errors))


async def call_groq_vision(image_bytes: bytes) -> dict:
    """Fallback: Invoke Groq Qwen3.8 27B Vision with a strict 10s timeout and no retry loops."""
    from groq import AsyncGroq

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key or "your_groq_api_key_here" in api_key:
        raise ValueError("GROQ_API_KEY is not configured.")

    client = AsyncGroq(api_key=api_key, timeout=VISION_TIMEOUT_SECONDS, max_retries=0)
    base64_encoded = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:image/jpeg;base64,{base64_encoded}"

    request_kwargs: Dict[str, Any] = {
        "model": GROQ_VISION_MODEL,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": VISION_SYSTEM_PROMPT},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            }
        ],
        "temperature": 0.1,
        "max_tokens": 1024,
        "response_format": {"type": "json_object"},
    }

    try:
        response = await client.chat.completions.create(
            **request_kwargs,
            extra_body={"reasoning_effort": "none"},
        )
    except Exception as first_err:
        err_str = str(first_err).lower()
        if "reasoning_effort" in err_str or "extra_body" in err_str or "400" in err_str:
            logger.info("Groq rejected reasoning_effort parameter; retrying standard JSON completion...")
            response = await client.chat.completions.create(**request_kwargs)
        else:
            raise

    content = response.choices[0].message.content if response.choices else None
    return _normalize_vision_payload(_clean_json_output(content))


async def extract_packaging_data(raw_image_bytes: bytes) -> Tuple[dict, dict]:
    """
    Main low-latency vision pipeline:
    1. Preprocesses & compresses image to max 1024x1024.
    2. Runs fast Gemini Vision primary ("gemini-3.5-flash-lite", 10s timeout) ->
       "gemini-3.8-flash" (10s timeout).
    3. Falls back to Groq "qwen/qwen3.8-27b" (10s timeout) if Gemini is unavailable.
    Returns: (parsed_data, telemetry_metadata)
    """
    start_time = time.time()
    compressed_bytes, width, height = preprocess_image(raw_image_bytes)

    model_used = GEMINI_PRIMARY_MODEL
    fallback_triggered = False
    result_data: Optional[Dict[str, Any]] = None
    gemini_err_msg: Optional[str] = None

    # Attempt Primary Engine: Fast Gemini Vision
    try:
        result_data, model_used = await call_gemini_vision(compressed_bytes)
        fallback_triggered = model_used != GEMINI_PRIMARY_MODEL
    except Exception as gemini_err:
        gemini_err_msg = _sanitize_error(gemini_err)
        logger.warning(
            f"Gemini Vision unavailable ({gemini_err_msg}). Falling back to Groq {GROQ_VISION_MODEL}..."
        )
        fallback_triggered = True
        model_used = GROQ_VISION_MODEL
        try:
            result_data = await call_groq_vision(compressed_bytes)
        except Exception as groq_err:
            groq_err_msg = _sanitize_error(groq_err)
            logger.error(
                f"Both Gemini Vision and Groq fallback failed. Gemini errors: {gemini_err_msg} | Groq error: {groq_err_msg}"
            )
            raise RuntimeError(
                f"Both Gemini Vision and Groq fallback failed. (Gemini: {gemini_err_msg}; Groq: {groq_err_msg})"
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
