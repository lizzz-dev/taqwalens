<div align="center">

<img src="docs/assets/taqwalens-3d-hero.svg" alt="TaqwaLens 3D Packaging Scanner & E-Code Auditor Hero" width="100%" />

<br /><br />

[![Live App](https://img.shields.io/badge/Live%20Demo-taqwa--lens.vercel.app-1E3A2F?style=for-the-badge&logo=vercel&logoColor=D4AF37)](https://taqwa-lens.vercel.app/)
[![Next.js 16](https://img.shields.io/badge/Next.js%2016.3.8-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Three.js](https://img.shields.io/badge/Three.js%203D-000000?style=for-the-badge&logo=three.js&logoColor=D4AF37)](https://threejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Gemini Vision](https://img.shields.io/badge/Gemini%20Vision-3.5%20Flash--Lite-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Groq Fallback](https://img.shields.io/badge/Groq-Qwen3.8%2027B-F55036?style=for-the-badge)](https://groq.com/)
[![Indexed Additives](https://img.shields.io/badge/Database-729%20Entries-059669?style=for-the-badge)](#additive-database--multi-madhhab-engine)

<p>
  <strong>Check any food label, know what is inside.</strong><br />
  A multimodal Halal ingredient and E-code compliance auditor combining fast Vision OCR, OpenFoodFacts barcode lookups, a deterministic <strong>729-entry</strong> additive knowledge base, configurable Sunni Madhhab profiles, and bilingual <strong>English / Roman Urdu</strong> guides.
</p>

<p>
  <a href="https://taqwa-lens.vercel.app/">Live Deployment</a> •
  <a href="#key-capabilities">Capabilities</a> •
  <a href="#interactive-3d-components">3D Visuals</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#api-reference">API Reference</a> •
  <a href="#local-setup">Local Setup</a> •
  <a href="#project-audit-notes">Audit Notes</a>
</p>

</div>

---

## Overview

TaqwaLens inspects grocery packaging photos and UPC/EAN barcodes under a **"Glass Box" architecture**: multimodal LLMs only extract verbatim text and certification logos from labels, while a deterministic Python rule engine checks every ingredient against **729 curated records** (**717 E-codes** from `E100` to `E1520` plus **12 key non-E-code items** like `GELATIN`, `CARMINE`, `RENNET`, `PEPSIN`, `L-CYSTEINE`, `SHELLAC`, `LARD`, `TALLOW`, `WHEY`, `ALCOHOL`, `PORK GELATIN`, and `VANILLA EXTRACT`).

Unknown or unlisted ingredients are never silently assumed Halal — they are explicitly labeled **`NEEDS_REVIEW`** (`Unverified / Not in E-code database`) alongside a live scan-confidence assessment.

---

## Interactive 3D Components

TaqwaLens pairs its warm editorial palette (Cream `#FAF8F5`, Dark Emerald `#1E3A2F`, Antique Gold `#D4AF37`) with hardware-accelerated Three.js and Framer Motion components:

<div align="center">
  <img src="docs/assets/taqwalens-3d-seal.svg" alt="TaqwaLens 3D Trust Seal & Multi-Madhhab Logic" width="100%" />
</div>

| Component | Technology | Role in App |
| :--- | :--- | :--- |
| **`ProductLens3D`** | Three.js WebGL (`ssr: false`) | Interactive levitating 3D grocery carton with a brass magnifying lens, scanning beam, and pointer tilt in the studio hero. |
| **`Compliance3DShowcase`** | Three.js WebGL (`ssr: false`) | 8-pointed *Rub el Hizb* gold and emerald Trust Seal with gyroscopic orbital rings, particles, drag-to-rotate spring physics, and live DB counter (`729 Additives`). |
| **`Logo3D`** | Three.js + SVG fallback | Rotating miniature optical gold-and-emerald emblem in the navbar with a crisp inline SVG fallback. |
| **`AmbientGlassAura`** | GPU `translate3d` rAF loop | Smooth 60fps pointer-parallax emerald background glow updated directly on DOM refs (zero React re-render overhead). |
| **`VerdictCard` 3D Tilt** | Framer Motion springs | Subtle `rotateX`/`rotateY` perspective card tilt driven by cursor position over the audit verdict summary. |

---

## Key Capabilities

### 1. Multi-Modal Label & Barcode Scanner (`Scanner.tsx`)
- **Photo Upload**: Drag-and-drop or file picker (`JPEG`, `PNG`, `WEBP`) with client-side canvas downsampling (`<= 1024px`) and a `20s` `AbortController` timeout.
- **Live Camera Capture**: WebRTC rear-camera preview (`facingMode: "environment"`), `150ms` white shutter flash overlay, immediate in-place frozen preview with `"Scanning label..."` status, automatic webcam teardown on capture, `"Retake Photo"` flow, and permission retry UI.
- **UPC / EAN Barcode Lookup**: Supports `6` to `14` digit numeric barcodes (plus 1-click samples) via OpenFoodFacts v2. If OpenFoodFacts lacks an ingredients list for a barcode, the API cleanly returns `HTTP 422` prompting a label photo scan instead of substituting placeholder items.

### 2. Low-Latency Vision OCR Pipeline (`backend/services/vision.py`)
- Server-side Pillow normalization & JPEG compression (`<= 1024x1024`, quality `80`).
- **Primary**: Direct REST call to Google **`gemini-3.5-flash-lite`** (`10s` strict timeout).
- **Fallback 1**: Direct REST call to **`gemini-3.8-flash`** (`10s` timeout).
- **Fallback 2**: Groq **`qwen/qwen3.8-27b`** (`10s` timeout, `max_retries=0`, JSON mode).
- **Schema Normalization & Guardrails**: `_normalize_vision_payload` coerces missing or nested JSON keys and enforces `HTTP 422` when non-food or front-of-pack photos lack legible ingredients, paired with a `10MB` ceiling (`HTTP 413`) and magic-byte + Pillow validation (`HTTP 400`).

### 3. Additive Database & Multi-Madhhab Engine
- **729 Total Records** (`backend/data/additives_db.py`): `717` E-codes + `12` high-risk ingredients (**`651` Halal**, **`72` Mushbooh**, **`6` Haram**), citing JAKIM MS 1500:2019, IFANCA, SANHA, HMC UK, and Codex Alimentarius.
- **4 Juristic Profiles (`backend/services/engine.py`)**:
  - **Standard**: Baseline database consensus.
  - **Hanafi**: Reclassifies `E120` (Carmine / Cochineal) as **`HARAM`** and notes classical Hanafi permissibility for verified non-porcine `RENNET`.
  - **Shafi'i**: Flags `RENNET` and `PEPSIN` as **`MUSHBOOH`** requiring Dhabihah slaughter proof.
  - **Strict (`Wara'`)**: Flags all doubtful additives for mandatory brand verification.
- **Honest `NEEDS_REVIEW` Classification**: Unmatched ingredients not found in `additives_db` or explicit food staples are marked `NEEDS_REVIEW` (`"Unverified / Not in E-code database"`), never silently passed as `HALAL`.

### 4. Genuine Evidence, Roman Urdu Guides & Exhibition Resilience
- **Genuine Scan Confidence (`VerdictCard.tsx`)**: Computes extracted item count, matched vs. `NEEDS_REVIEW` counts, and `High` / `Medium` / `Low` confidence with a `"Low Confidence Scan"` photo-retake alert and an **Extracted Label Evidence** strip quoting exact `raw_text` snippets for flagged items.
- **English / Roman Urdu Tap-to-Explain (`IngredientGrid.tsx` + `lib/ecodeExplainer.ts`)**: Status-matched expandable breakdown with a toggle between plain English and **Roman Urdu** (*Aasan Samajh* / *Label par kya check karein*) for `E471`, `E120`, `E441`, `Rennet`, `E631`, `E627`, `E322`, `E901`, `E903`, `E476`, `E472`, and `E150d`.
- **Offline-Safe 2×2 Test Lab Presets (`DemoPresetsTray.tsx` + `lib/cachedPresets.ts`)**: Instant demos (`Indomie Mi Goreng`, `Lotus Biscoff Spread`, `Red Velvet Macarons`, `Haribo Goldbears`) attempt live `/api/audit` (`6s` timeout) and fall back seamlessly to verified offline cache while updating badges reactively (e.g., `Macarons` flips from `MUSHBOOH` to `HARAM` immediately when switching Fiqh to `Hanafi`).
- **Ask Sheikh AI Drawer (`AskSheikhAI.tsx` + `backend/services/fiqh_chat.py`)**: Accessible right from the **`Ask Fiqh AI`** navbar button anytime (before or after scanning) and inline under results. Uses **`gemini-3.5-flash-lite`** -> **`gemini-3.8-flash`** -> deterministic rule-grounded fallback (with greeting handling and clean markdown rendering).
- **Consumer & Reporting Tools**:
  - **Brand Inquiry Drawer (`InquiryDrawer.tsx`)**: Editable consumer inquiry `<textarea>` and X/Twitter draft with deduplicated flagged ingredient lines.
  - **Product Comparison (`ProductComparisonModal.tsx`)**, **Quick E-Code Search (`QuickSearchModal.tsx`, `Cmd/Ctrl+K`)**, **Local History (`HistoryDrawer.tsx`)**, **Printable Product Report (`/certificate`)** reading active audits from `localStorage`, and **Presentation Deck (`/presentation` + `.pptx`)**.

---

## Architecture

```mermaid
flowchart TD
    UI["Next.js 16 Frontend<br/>(React 19, Tailwind CSS 4, Three.js, Framer Motion)"]
    API["FastAPI Backend<br/>(backend/main.py on Vercel Python)"]
    Gem1["Primary OCR: Gemini 3.5 Flash-Lite<br/>(Direct REST, 10s timeout)"]
    Gem2["Fallback 1: Gemini 3.8 Flash<br/>(Direct REST, 10s timeout)"]
    Groq["Fallback 2: Groq Qwen3.8 27B<br/>(JSON mode, 10s timeout)"]
    OFF["OpenFoodFacts API v2<br/>(Strict 422 if ingredients missing)"]
    Engine["Deterministic Compliance Engine<br/>(729 entries, NEEDS_REVIEW guard, 4 Madhhabs)"]
    Chat["Ask Sheikh AI<br/>(Gemini 3.5/3.8 -> Rule Fallback + Greetings)"]

    UI -->|"POST /api/audit (20s client timeout)"| API
    UI -->|"GET /api/barcode/{upc}"| API
    UI -->|"GET /api/ecode/{code}"| API
    UI -->|"POST /api/ask-fiqh"| API
    API --> Gem1
    Gem1 -.->|"On error / timeout"| Gem2
    Gem2 -.->|"On error / timeout"| Groq
    API --> OFF
    Gem1 --> Engine
    Gem2 --> Engine
    Groq --> Engine
    OFF --> Engine
    API --> Chat
    Engine -->|"AuditResponse JSON (or offline preset cache)"| UI
```

---

## Repository Structure

```text
taqwalens/
├── docs/assets/
│   ├── taqwalens-3d-hero.svg        # Animated 3D isometric scanner hero SVG
│   └── taqwalens-3d-seal.svg        # Animated 3D Trust Seal & multi-Madhhab SVG
├── api/
│   └── index.py                     # Root Vercel ASGI entrypoint
├── backend/
│   ├── data/additives_db.py         # 729-entry database (717 E-codes + 12 ingredients)
│   ├── models/schemas.py            # Pydantic v2 contracts
│   ├── services/
│   │   ├── engine.py                # Multi-Madhhab compliance engine & inquiry drafts
│   │   ├── fiqh_chat.py             # Gemini 3.5/3.8 Fiqh Q&A + greeting/rule fallback
│   │   └── vision.py                # Pillow compression + Gemini/Groq 10s OCR pipeline
│   ├── tests/test_backend.py        # Backend pytest suite
│   ├── generate_presentation.py     # PPTX deck builder
│   ├── main.py                      # FastAPI endpoints, headers & exception envelopes
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── page.tsx                 # Main studio, Ask Fiqh AI drawer & offline presets
│   │   ├── certificate/page.tsx     # Printable product report (localStorage-backed)
│   │   └── presentation/page.tsx    # Interactive 10-slide presentation view
│   ├── components/
│   │   ├── 3d/                      # ProductLens3D, Compliance3DShowcase, Logo3D (+ legacy 3D files)
│   │   └── *.tsx                    # Scanner, VerdictCard, IngredientGrid, AskSheikhAI, Navbar, modals
│   ├── lib/
│   │   ├── api.ts                   # API client with AbortController signal support
│   │   ├── cachedPresets.ts         # Offline cached AuditResponse presets
│   │   ├── ecodeExplainer.ts        # Plain-English & Roman Urdu additive guides
│   │   └── soundEffects.ts          # Procedural Web Audio cues
│   └── public/
│       ├── manifest.webmanifest
│       └── sw.js                    # Network-first HTML / cache-first static v2 worker
├── vercel.json                      # Vercel Services routing (/api/* -> backend, /* -> frontend)
└── README.md
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` / `/api/health` | Service status, API key availability flags (no secret exposure), and `total_additives_indexed` (`729`). |
| `GET` | `/api/ecode/{code}` / `/ecode/{code}` | Lookup an E-number or ingredient name (e.g. `E471`, `carmine`). |
| `POST` | `/api/audit` / `/audit` | Multipart image audit (`file`, optional `madhhab`); enforces `10MB` limit (`413`), magic bytes (`400`), and ingredient-panel guard (`422`). |
| `GET` | `/api/barcode/{upc}` / `/barcode/{upc}` | Queries OpenFoodFacts v2 (optional `madhhab` query param); returns `422` if ingredients are missing. |
| `POST` | `/api/ask-fiqh` / `/api/fiqh/ask` | Contextual Q&A endpoint returning `{ answer, model_used, scholar_citations }` (aliased at `/ask-fiqh` and `/fiqh/ask`). |

---

## Local Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and `npm`
- A **Google Gemini API key** and/or **Groq API key**

### 1. Clone & Configure `.env`
```bash
git clone https://github.com/lizzz-dev/taqwalens.git
cd taqwalens
```

Create `.env` in the repository root:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GROQ_API_KEY=your_groq_api_key_here
# Optional: comma-separated extra allowed CORS origins
# CORS_ORIGINS=https://example.com
```

### 2. Run Backend (FastAPI)
```bash
python -m venv backend/venv
# Windows: backend\venv\Scripts\activate
# macOS/Linux: source backend/venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 3. Run Frontend (Next.js 16)
```bash
cd frontend
npm install
npm run dev
```
- Studio URL: `http://localhost:3000` (offline demo presets work even when the backend is stopped)
- Production build check: `npm --prefix frontend run build`

---

## Project Audit Notes

During the latest full-stack repository and live-deployment audit (`https://taqwa-lens.vercel.app/`):
- **Live Production Health (`GET /api/health`)**: Confirmed HTTP `200`, `status: "healthy"`, `groq_configured: true`, `gemini_configured: true`, and `total_additives_indexed: 729`.
- **Frontend Production Build**: Next.js 16.3.8 Turbopack and TypeScript checks pass cleanly (`0` errors, `7/7` static routes prerendered).
- **Known Test & Legacy Items in Repo**:
  - `backend/tests/test_backend.py` (`test_unlisted_ingredient_classification`) still expects the older `VerdictStatus.HALAL` behavior for unknown terms, whereas `backend/services/engine.py` now classifies unlisted ingredients as `VerdictStatus.NEEDS_REVIEW` (`"Unverified / Not in E-code database"`).
  - Unused legacy components (`AuthGateway.tsx`, `AuthCard3D.tsx`, `HeroSpline.tsx`, `PlayfulCompanion.tsx`, `AuditPreviewCard.tsx`) remain in `frontend/components/` outside the active `/` route.

---

## Disclaimer

TaqwaLens provides educational ingredient analysis referencing published standards (JAKIM MS 1500:2019, IFANCA, SANHA, HMC UK, Codex Alimentarius). It is not a formal religious decree (*fatwa*) or an official Halal certification; confirm ambiguous products directly with the manufacturer or a qualified scholar.
