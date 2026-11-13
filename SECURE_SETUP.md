# Secure local setup

The web page now sends chat requests only to the same-origin `/api/chat` endpoint. The server calls Gemini using a key held in its environment; the browser never receives the provider key.

## Run locally

Requirements: Node.js 20 or newer.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to your own key.
3. Start the server: `npm start`
4. Open <http://localhost:3000>.

Never commit `.env` or paste a private key into frontend code. If a key has previously been committed or shared, revoke it and create a replacement.

## Deployment

Deploy the Node app to a host that supports server-side environment variables and HTTPS. Configure `GEMINI_API_KEY` in the host's secret/environment-variable settings; optionally set `GEMINI_MODEL` and `PORT`. Do not deploy this as a static-only GitHub Pages site: static hosting cannot run `server.js` or protect the provider key.

The chat route validates message shape and image types/sizes, limits request size, and applies an in-memory per-IP rate limit. For a multi-instance or public production deployment, configure a shared rate-limit store, review the limits for your expected traffic, and add monitoring/abuse controls. Use the hosting provider's trusted-proxy settings carefully so clients cannot spoof IP addresses.

## Data and privacy

Prompts and attached images are sent to the configured AI provider to generate responses. The app does not intentionally save chat history on the server; chat history is held in the current browser tab. Tell users what provider processes their data and review that provider's data terms before launch.
