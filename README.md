# Real-Time ISS and News Intelligence

Vite + React + TypeScript dashboard with:

- Live ISS tracking (polls every 15s) + trajectory path (last 15 points)
- ISS speed computed via Haversine
- Nearest place (reverse geocode)
- People in space right now
- News dashboard (2 categories, 5 articles each) with search/sort/refresh + 15 min cache
- Charts (ISS speed line, news distribution doughnut)
- AI chatbot that answers **only** from dashboard data

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Notes:
- News in local dev uses a Vite proxy (`/newsapi`) and reads `VITE_NEWS_API_KEY`.
- Chatbot in local dev calls Hugging Face directly and reads `VITE_HF_TOKEN`.

## Deploy on Vercel

Set these environment variables in Vercel:

- `NEWS_API_KEY`
- `HF_TOKEN`
