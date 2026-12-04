<div align="center">
  <img width="1200" height="475" alt="AI Interior Design Consultant" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# AI Interior Design Consultant

A React and Vite prototype for trying AI-assisted room redesigns. Images submitted for generation or refinement are sent to Google Gemini through the local server API.

## Run locally

**Prerequisite:** Node.js

1. Install dependencies: `npm install`
2. Create `.env.local` from `.env.example` and set `GEMINI_API_KEY` there. Keep this key server-side; never add a `VITE_` prefix or commit the secret.
3. Start the Express and Vite development server: `npm run dev`
4. Open `http://localhost:3000`.

The browser calls `/api/generate` and `/api/refine`; the server validates image inputs and makes the Gemini requests. The key is not included in the browser bundle.

## Deployment

`npm run build` builds the static client only. To keep AI features working, deploy the Node server and client together, provide `GEMINI_API_KEY` as a server environment variable, and put authentication, rate limits, and usage controls in front of the API before making it public. Do not use a static-only host or `vite preview` as the production API server.

The AI Studio preview may use its own managed runtime and is separate from this local Express API.
