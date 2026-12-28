# TaqwaLens — Agentic Food Ingredient & E-Code Compliance Auditor

<div align="center">

![TaqwaLens](https://img.shields.io/badge/TaqwaLens-Halal%20Compliance%20Auditor-1E3A2F?style=for-the-badge&logoColor=D4AF37)
![Next.js 16](https://img.shields.io/badge/Next.js%2016-000000?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript%205-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS%204-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=three.js&logoColor=white)
![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-18%20Tests-success?style=for-the-badge&logo=pytest&logoColor=white)

**An agentic food ingredient and E-code compliance auditor that inspects packaging labels and UPC/EAN barcodes against a 729-entry E-code & additive database and configurable Islamic juristic profiles.**

Built for the **Pak Angels Generative AI Cohort final hackathon (Cohort 11)**.

🌐 **Live Demo:** [https://taqwa-lens.vercel.app](https://taqwa-lens.vercel.app)

[Overview](#overview) • [Key Features](#key-features) • [Architecture](#architecture) • [Repository Structure](#repository-structure) • [API Reference](#api-reference) • [Quick Start](#quick-start) • [Tests](#automated-test-suite)

</div>

---

## Overview

TaqwaLens combines multimodal vision OCR, OpenFoodFacts barcode lookup, and a deterministic additive knowledge base to audit grocery packaging labels. It extracts declared ingredients, cross-references them against **729 indexed entries** (**717 E-codes** spanning `E100`–`E1519` plus **12 key non-E-code ingredients** such as `GELATIN`, `CARMINE`, `RENNET`, `PEPSIN`, `L-CYSTEINE`, `SHELLAC`, `LARD`, `TALLOW`, `WHEY`, `ALCOHOL`, `PORK GELATIN`, and `VANILLA EXTRACT`), flags ambiguous (*Mushbooh*) or prohibited (*Haram*) items, applies configurable Madhhab rules, and generates brand inquiry drafts and a printable verification certificate.

---

## Key Features

### 1. Packaging Label OCR & Barcode Lookup
- **Image Upload & Live Camera (`Scanner.tsx`)**: Drag-and-drop photo upload (JPEG, PNG, WEBP) or WebRTC rear-camera capture (`facingMode: "environment"`), with client-side canvas downsampling and server-side Pillow compression to ≤ `1024×1024` JPEG.
- **Vision OCR Pipeline (`backend/services/vision.py`)**:
  - **Primary:** Groq LPU running `llama-3.2-11b-vision-preview` in JSON mode.
  - **Fallback:** Google Gemini via `google-genai` SDK (`gemini-3.5-flash-lite`, `gemini-flash-latest`, `gemini-3.8-flash`), with an HTTP REST fallback to `gemini-3.5-flash-lite`.
- **UPC/EAN Barcode Lookup (`/api/barcode/{upc}`)**: Manual 6–14 digit barcode input with quick-test sample barcodes, resolving ingredient declarations, additive tags, and Halal label tags via the OpenFoodFacts v2 API (`world.openfoodfacts.org`).
- **5 Instant Demo Presets (`DemoPresetsTray.tsx`)**: Preloaded sample audits for Indomie Mi Goreng, Haribo Goldbears (EU), Doritos Nacho Cheese, Red Velvet Macarons, and Lotus Biscoff Spread.
- **Input Validation & Non-Food Guardrails**: Enforces a `10MB` upload ceiling (`HTTP 413`), magic-byte and Pillow integrity verification (`HTTP 400`), and `HTTP 422` rejection when no food label or legible ingredients are detected.

### 2. Multi-Madhhab Engine & 729-Entry Database
- **Indexed Additive Knowledge Base (`backend/data/additives_db.py`)**: `729` total entries (`717` E-codes + `12` non-E-code ingredients), classified as `651` Halal, `72` Mushbooh, and `6` Haram, referencing JAKIM MS 1500:2019, IFANCA, SANHA, HMC UK, and Codex Alimentarius.
- **Configurable Juristic Profiles (`backend/services/engine.py`)**:
  - **Standard**: Uses the base database classification.
  - **Hanafi**: Reclassifies `E120` (Carmine / Cochineal) as `HARAM` and treats non-porcine `RENNET` as `HALAL`.
  - **Shafi'i**: Flags `RENNET` and `PEPSIN` as `MUSHBOOH` pending verified Dhabihah slaughter proof.
  - **Strict**: Keeps `MUSHBOOH` items flagged for mandatory producer inquiry.
- **Allergen & Dietary Tagging**: Heuristic detection for `Wheat (Gluten)`, `Dairy / Milk`, `Tree Nuts / Peanuts`, `Soy`, `Egg`, and `Fish / Shellfish`, plus `Vegan Suitable`, `Vegetarian`, and `Gluten-Free Formula` tags.

### 3. Spatial 3D UI & Procedural Audio
- **3D Welcome Gateway (`AuthGateway.tsx`, `AuthCard3D.tsx`)**: Hash-routed onboarding badge (`#gateway` / `#studio`) with Madhhab selection and `localStorage` session persistence.
- **3D Product Carton (`ProductLens3D.tsx`)**: Interactive Three.js food carton scene with cursor parallax.
- **3D Trust Seal (`Compliance3DShowcase.tsx`)**: Gold and emerald 8-pointed *Rub el Hizb* medallion featuring Arabic calligraphy (`حلال`).
- **Additional 3D & Audio Modules**: `Logo3D.tsx`, `HeroSpline.tsx` (`@splinetool/react-spline`), `PlayfulCompanion.tsx`, and a procedural Web Audio feedback manager (`lib/soundEffects.ts`).

### 4. Compliance Dossier, Assistant & Consumer Tools
- **Verdict Card & Ingredient Breakdown (`VerdictCard.tsx`, `IngredientGrid.tsx`)**: Color-coded verdicts (`#059669` Halal, `#D97706` Mushbooh, `#DC2626` Haram, `#64748B` Needs Review) with per-ingredient status and rationale.
- **Quick Additive Search (`QuickSearchModal.tsx`)**: Direct lookup against `GET /api/ecode/{code}`.
- **1-Click Brand Inquiry Drawer (`InquiryDrawer.tsx`)**: Pre-composed consumer care email and ≤280-character X/Twitter post drafts for flagged ingredients.
- **Ask Sheikh AI (`AskSheikhAI.tsx`, `backend/services/fiqh_chat.py`)**: Contextual Q&A powered by Groq `llama-3.3-70b-versatile`, falling back to `gemini-2.5-flash` (REST) and then a deterministic Fiqh knowledge base.
- **Product Comparison (`ProductComparisonModal.tsx`)**: Side-by-side comparison presets across formulations and regional variants.
- **Scan History (`HistoryDrawer.tsx`) & Printable Certificate (`PrintCertificateModal.tsx`, `/certificate`)**: Generates a printable dossier view with a `TL-XXXXX-YYYY` identifier and print-to-PDF support.
- **Built-in Presentation (`/presentation`)**: Interactive slide deck view alongside `TaqwaLens_Presentation.pptx` (generated via `backend/generate_presentation.py`).

### 5. Security Hardening & PWA Support
- **API Hardening (`backend/main.py`)**: CORS allowlist (`localhost:3000`, `127.0.0.1:3000`, optional `CORS_ORIGINS`, plus `https://.*\.vercel\.app`), defensive HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`), and sanitized error envelopes that avoid exposing stack traces.
- **Progressive Web App**: Includes `manifest.webmanifest`, `sw.js`, and `PWAInstallBanner.tsx`.

---

## Architecture

```mermaid
flowchart TD
    Client["Next.js 16 Frontend<br/>(React 19, TypeScript, Tailwind CSS 4, Three.js)"]
    API["FastAPI Backend<br/>(backend/main.py, Vercel Python entrypoint)"]
    Vision["Vision OCR Pipeline<br/>(Groq llama-3.2-11b-vision-preview)"]
    Gemini["Gemini Flash Fallback<br/>(gemini-3.5-flash-lite / flash-latest / 3.8-flash)"]
    Barcode["Barcode Lookup<br/>(OpenFoodFacts API v2)"]
    Engine["Compliance Engine<br/>(729 entries: 717 E-codes + 12 ingredients)"]
    Fiqh["Ask Sheikh AI<br/>(Groq llama-3.3-70b / gemini-2.5-flash / Rule Fallback)"]

    Client -->|"POST /api/audit (image + madhhab)"| API
    Client -->|"GET /api/barcode/{upc}"| API
    Client -->|"GET /api/ecode/{code}"| API
    Client -->|"POST /api/ask-fiqh"| API
    API --> Vision
    Vision -.->|"Fallback on error / 429"| Gemini
    API --> Barcode
    Vision --> Engine
    Gemini --> Engine
    Barcode --> Engine
    API --> Fiqh
    Engine -->|"AuditResponse JSON"| Client
```

---

## Repository Structure

```text
taqwalens/
├── .brain/                     # PRD, architecture, data contract, and task ledger docs
├── api/
│   └── index.py                # Root Vercel ASGI entrypoint exposing backend.main:app
├── backend/
│   ├── data/
│   │   └── additives_db.py     # 729-entry database (717 E-codes + 12 non-E-code items)
│   ├── models/
│   │   └── schemas.py          # Pydantic request/response schemas
│   ├── services/
│   │   ├── engine.py           # Compliance scoring, Madhhab overrides, allergens, drafts
│   │   ├── fiqh_chat.py        # Ask Sheikh AI (Groq -> Gemini -> deterministic fallback)
│   │   └── vision.py           # Image preprocessing + Groq/Gemini OCR pipeline
│   ├── tests/
│   │   └── test_backend.py     # 18 unit & integration tests (pytest)
│   ├── assets_presentation/    # Visual assets used by generate_presentation.py
│   ├── generate_presentation.py
│   ├── main.py                 # FastAPI app, security middleware, and route handlers
│   └── requirements.txt
├── frontend/
│   ├── api/
│   │   └── index.py            # Frontend-scoped Vercel ASGI entrypoint
│   ├── app/
│   │   ├── certificate/page.tsx
│   │   ├── presentation/page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx            # Main Studio & #gateway hash router
│   ├── components/
│   │   ├── 3d/                 # ProductLens3D, Compliance3DShowcase, AuthCard3D, Logo3D, HeroSpline, PlayfulCompanion
│   │   └── *.tsx               # Scanner, VerdictCard, IngredientGrid, InquiryDrawer, AskSheikhAI, modals, PWA banner
│   ├── lib/                    # api.ts, soundEffects.ts, types.ts, utils.ts
│   ├── public/                 # manifest.webmanifest, sw.js, icons, TaqwaLens_Presentation.pptx
│   ├── next.config.ts
│   ├── package.json            # Next.js 16.3.8, React 19.2.8, Tailwind CSS 4, Three.js 0.186.1
│   └── tsconfig.json
├── package.json                # Root workspace wrapper scripts
├── pytest.ini
├── requirements.txt
├── run_dev.bat / run_dev.ps1   # Local Windows dev launchers
├── TaqwaLens_Presentation.pptx
└── vercel.json                 # Vercel Services routing (/api/* -> backend, /* -> frontend)
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` / `/api/health` | Service readiness, API key presence flags (no secrets), and `total_additives_indexed` (`729`). |
| `GET` | `/api/ecode/{code}` / `/ecode/{code}` | Lookup an E-code or additive name (e.g., `E471`, `carmine`). |
| `POST` | `/api/audit` / `/audit` | Multipart image upload (`file`, optional `madhhab`); validates size/magic bytes, runs OCR, and returns `AuditResponse`. |
| `GET` | `/api/barcode/{upc}` / `/barcode/{upc}` | Queries OpenFoodFacts v2 for a numeric UPC/EAN barcode (optional `madhhab` query param) and audits extracted ingredients. |
| `POST` | `/api/ask-fiqh` / `/api/fiqh/ask` | Interactive Q&A endpoint returning `{ answer, model_used, scholar_citations }`. Aliased at `/ask-fiqh` and `/fiqh/ask`. |

---

## Quick Start

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and `npm`
- A **Groq API key** and/or **Google Gemini API key** (configured in a root `.env` file)

### 1. Clone & Configure Environment
```bash
git clone https://github.com/lizzz-dev/taqwalens.git
cd taqwalens
```

Create a `.env` file in the repository root:
```env
GROQ_API_KEY=your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
# Optional: comma-separated extra allowed CORS origins
# CORS_ORIGINS=https://example.com
```

### 2. Run Backend (FastAPI)
```bash
python -m venv backend/venv

# Windows
backend\venv\Scripts\activate
# macOS / Linux
# source backend/venv/bin/activate

pip install -r backend/requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
- Swagger UI: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 3. Run Frontend (Next.js 16)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:3000`

On Windows with `backend\venv` already set up, you can also launch both services via `run_dev.ps1` or `run_dev.bat`.

### Deployment
Configured for Vercel via [vercel.json](vercel.json), routing `/api/(.*)` to the FastAPI `backend` service and `/(.*)` to the Next.js `frontend` service.

---

## Automated Test Suite

`backend/tests/test_backend.py` contains **18** pytest unit and integration tests covering additive database count and normalization, image preprocessing, verdict and color rules, multi-Madhhab overrides, allergen/dietary tagging, magic-byte validation, payload limits, security headers, non-food `HTTP 422` guards, mocked `/api/audit` and `/api/barcode/{upc}` flows, `/api/ecode/{code}`, and `/api/ask-fiqh`.

```bash
# Run backend test suite
pytest backend/tests -v

# Verify frontend production build
npm --prefix frontend run build
```

---

## Educational Notice

TaqwaLens is built for educational ingredient transparency and consumer awareness. It references published standards (JAKIM MS 1500:2019, IFANCA, SANHA, HMC UK, Codex Alimentarius) and does not replace accredited Halal certification audits or formal religious decrees (*fatwas*).
