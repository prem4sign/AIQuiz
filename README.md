# Fieldnotes — AI, in practice

A small, responsive AI/ML/automation study quiz. The starter set is available immediately; answer feedback includes a short explanation. The optional **Generate fresh questions** action calls OpenAI from a Vercel serverless function, so the API key never enters browser code.

## Run locally

```sh
npm install
npm run dev
```

The curated question set works locally. To use fresh-question generation, run with Vercel's local development server and configure `OPENAI_API_KEY` in a local `.env` file (never commit it):

```sh
npx vercel dev
```

Set `OPENAI_MODEL` optionally to choose another model that supports the Responses API and structured JSON output. The default is `gpt-4.1-mini`.

## Deploy on Vercel

1. Import this repository into Vercel. Vercel detects the Vite app and the `/api/generate` function.
2. In **Project Settings → Environment Variables**, add `OPENAI_API_KEY` with your key. Optionally set `OPENAI_MODEL`.
3. Deploy. The fixed starter quiz works without an API key; the fresh-question action requires it.

Progress is stored in the current browser's local storage. Fresh AI-generated questions are added to the current in-memory practice set and are not saved after a page reload.
