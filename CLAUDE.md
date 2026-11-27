# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Prism is a nutrition app: the user scans a barcode (or types a food), and a server asks Google Gemini for an assessment tailored to the user's profile (goals, activity level, language, explanation depth). Three independent sub-projects live in one repo, each with its own dependencies:

- `app/` — React Native / Expo mobile client (TypeScript)
- `backend-py/` — FastAPI server (Python). This is the active backend and where new work (e.g. the alternatives agent) happens.
- `backend/` — original Next.js server. Only implements `POST /api/analyze`; kept for parity.

There are no tests in any sub-project.

## Commands

```bash
# FastAPI server (backend-py/)
cd backend-py && conda activate prism   # locally a conda env, not the .venv from the README
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --env-file .env --reload
python -m app.agents.alternatives.graph   # runs the LangGraph agent once with ALTERNATIVES_PROMPT

# Next.js server (backend/)
cd backend && npm install && npm run dev
npm run lint

# Mobile app (app/)
cd app && npm install && npx expo start
```

The app's server address is hard-coded as `BACKEND_URL` in `app/src/api.ts` (currently a LAN IP on port 8000; the README says 3000 — match whatever port uvicorn is started on).

`backend-py/requirements.txt` is incomplete: the code also imports `python-dotenv`, `httpx`, `langchain`, `langgraph`, and `langchain-google-genai`. Add them to requirements.txt when touching dependencies, otherwise the Docker/Elastic Beanstalk image will fail to start.

## Secrets

`backend-py/.env` (`GEMINI_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS`) and `serviceAccountKey.json` are gitignored and exist only locally. In production (AWS Elastic Beanstalk, via `backend-py/Dockerfile`, port 8080) the service account JSON is passed as `FIREBASE_CREDENTIALS_JSON` instead. `app/config.py` loads `.env` itself; `services/cache.py` picks credentials in the order JSON env → file path → default credentials.

## Architecture

### Request flow (analyze)
1. `app/src/screens/LogFoodScreen.tsx` scans a barcode with `expo-camera`, fetches the product from the Open Food Facts API directly from the device, and derives `category`/`subcategory` from the OFF taxonomy (subcategory = most specific known category tag, category = its parent).
2. It calls `analyzeFood()` in `app/src/api.ts` → `POST /api/analyze` with `{ data: ScannedData }`, where `ScannedData` includes the stored user profile.
3. The server hashes the food + profile into a cache key (`services/fingerprint.py`), checks Firestore collection `food_cache`, and on a miss calls Gemini with `SYSTEM_PROMPT` + `build_user_prompt()` in JSON mode, then stores the result.
4. Response shape: `{ success, source: "cache_hit" | "cache_miss_ai_call", data: { sugar_translation, isRecommended, calories, protein_g, carbs_g, fat_g } }`. The app then shows `ProductOverviewScreen` and saves to local history.

### Cache key compatibility
Both servers write to the same Firestore `food_cache` collection, so `backend-py/app/services/fingerprint.py` deliberately reproduces `backend/utils/fingerprint.ts` byte-for-byte (JS-style number formatting, sorted lowercased ingredients and goals, same defaults). Any change to what feeds the hash — or to the prompt/output schema, since cached results are returned as-is — must consider both implementations and the existing cached entries.

### Alternatives agent (in progress, branch `feature/alternatives`)
- Route: `POST /agent/alternatives` in `backend-py/app/routes/alternartives.py` (filename is misspelled; imported that way in `main.py`).
- `app/agents/alternatives/graph.py`: a tool-calling LangGraph loop, `START → agent ⇄ tools → respond → END`. `agent` is the Gemini model with tools bound; `tools_condition` routes to the `ToolNode` while the model asks for tool calls; `respond` makes one more `with_structured_output(AlternativesResponse)` call to turn the conversation into the response schema. `recursion_limit` caps the loop.
- `prompts.py` builds the user prompt from the incoming `ScannedData` (food + profile); the system prompt tells the model when to use its tools.
- `tools.py`: `search_food_categories` (LangChain `@tool`) wraps `search_category_candidates()`, which queries Open Food Facts classic search (`cgi/search.pl`; `search.openfoodfacts.org` no longer returns `categories_tags`) + taxonomy, using the same subcategory/parent rule as the app. `search_products_in_category` lists real products in a category tag (`/api/v2/search`) with barcode, brand, Nutri-Score, category/subcategory (via the same `classify()` rule) and macros per 100 g (the same basis the app's barcode scan uses). Open Food Facts search is rate-limited and often returns 503: `get_json()` retries 429/503 with backoff, successful product searches are cached in memory per tag, and tools return an `error` dict instead of raising. Add new tools to `TOOLS`.
- Response per alternative: `name, category, subcategory, macros (per 100 g), reason`. Barcode and Nutri-Score are model-facing only. `respond` asks the model for `FinalAnswer` (including a barcode for picked products and its own estimated macros/tags), then `products_seen()` matches each choice by barcode (exact name as fallback) against what the product-search tool actually returned and overwrites name/category/subcategory/macros with the real data. Unmatched choices keep the model's estimates. The server log line `Alternatives: N real products, M estimated` shows which happened.

### Shared data contracts
`ScannedData`/`UserProfile` are defined separately in `backend-py/app/schemas.py` (Pydantic), `backend/utils/fingerprint.ts`, and `app/src/api.ts` + `app/src/storage.ts`. Keep them in sync when adding fields (e.g. `category`/`subcategory` were added to all of them).

### Mobile app
- No backend persistence for users: profile (`@user_profile`) and food history (`@food_history`) live in AsyncStorage (`app/src/storage.ts`).
- Navigation (`App.tsx`): a stack containing a bottom-tab navigator (Home, LogFood, History, Profile) plus pushed `FoodDetail` and `ProductOverview` screens. The onboarding check in `App.tsx` is currently commented out, so onboarding shows on every launch.
- Gemini model names are set per backend: `MODEL_NAME` in `backend-py/app/config.py`, and inline in `backend/app/api/analyze/route.ts`.
