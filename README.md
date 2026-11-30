# StructAI

**From Chaos to Clarity. From Intent to Impact**

StructAI accepts text, images and browser voice input, then uses Google Gemini to return a structured preliminary analysis.

## Security architecture

- The browser sends requests only to this app's `POST /api/analyze` endpoint.
- The Gemini API key is read by `server.js` from the server environment (`.env` locally, or your hosting provider's environment settings in production).
- The API key is never placed in `prompt.html`, `prompt.css`, or `prompt.js`.
- The server serves only the three frontend files; it does not expose the project folder.
- The backend includes request validation, image type/signature checks, upload limits, per-IP rate limiting, security headers, and central error handling that avoids returning secrets or stack traces.

## Requirements

- Node.js 18 or newer
- A Gemini API key from https://aistudio.google.com/apikey

## Run on your computer (Windows)

1. Extract this ZIP file.
2. Open the extracted `StructAI-Secure` folder in VS Code.
3. Open the terminal in that folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Create your private environment file by copying `.env.example` and naming the copy `.env`.
6. Open `.env` and replace `PASTE_YOUR_GEMINI_API_KEY_HERE` with your own key.
7. Start the backend:

   ```bash
   npm start
   ```

8. Open http://localhost:3000 in your browser.

To check the backend configuration, open http://localhost:3000/api/health. It reports whether a key is configured, but never returns the key itself.

## Important: keep the API key private

- Do not paste your real key into frontend files.
- Do not upload `.env` to GitHub.
- Do not share screenshots or recordings that reveal the key.
- If a key is accidentally exposed, revoke it in Google AI Studio and create a new one.
- The `.gitignore` file excludes `.env` and `node_modules`.

## Deploy

### Netlify

The repo includes a `netlify.toml`. The frontend in `public/` is served by Netlify's CDN, and the Express backend runs on a Netlify Server (`netlify/server/index.mjs`) for `/api/*`. Netlify AI Gateway provides Gemini credentials automatically. To use your own key instead, add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the site's environment variables, scoped to Functions, and redeploy.

### Other Node.js hosts

For a Node.js host such as Render:

- Build command: `npm install`
- Start command: `npm start`
- Add `GEMINI_API_KEY` and `GEMINI_MODEL` in the hosting provider's private Environment settings.
- Do not upload `.env` to GitHub.
- The host supplies `PORT` in production.

## Useful commands

```bash
npm install
npm start
npm run dev
npm test
```

## Notes

- The model name is configurable with `GEMINI_MODEL`. The supplied default is the same value used in the original project; if Google AI Studio reports that it is unavailable for your key, set `GEMINI_MODEL` to a currently supported model name.
- `/api/health` exposes configuration status only, not credentials.
- AI output is preliminary and may be wrong. Verify important information independently.
