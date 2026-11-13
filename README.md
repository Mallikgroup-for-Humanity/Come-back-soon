# Shikshya Global AI

**Built in Nepal, for learners everywhere.**

Shikshya Global AI is an educational AI web experience exploring how conversational technology can make learning more interactive, accessible, and engaging. It is an open-source project and an evolving concept—not a claim that every feature is production-ready.

## Vision

We believe technology should help more people learn, create opportunity, and participate in a better future. Shikshya Global AI aims to support curious learners with a welcoming, student-focused experience.

## Current experience

- A responsive, dark-themed chat interface
- Educational assistant concept and learning-focused prompts
- Image and text-file attachment interface
- Optional browser speech-recognition interface where supported
- A terminal-inspired activity panel

Some interface features or integrations may need configuration and may not work in every browser or deployment environment.

## Run locally

This is a static HTML project. You can open `index.html` directly, or serve the project locally:

```bash
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## AI and API key security

The current HTML page is client-side code. **Do not put a private API key in `index.html`, commit it to Git, or deploy it in public frontend code.** A key entered into a browser-based page may be exposed to that browser and its user.

Before enabling real AI requests for other users, route requests through a backend/serverless function and store provider credentials in server-side environment variables. If you choose a bring-your-own-key flow, clearly explain that the key is used by the browser and do not store or transmit it anywhere except the chosen provider. A GitHub personal access token is not a Gemini model API key.

## Deployment

The repository can be hosted as a static site, but live AI functionality requires a separately configured and secured backend/provider integration. Set up deployment secrets in your hosting provider; never commit secrets to the repository.

## Project identity

- **Project:** Shikshya Global AI
- **Focus:** Education and learning technology
- **Origin:** Nepal
- **Vision:** An accessible, engaging learning experience for people around the world

## License

This project is distributed under the MIT License. See [`LICENSE`](LICENSE) for the full terms.

Copyright (c) 2026 mallik group / Niraj Mallik

## Get involved

Ideas, feedback, and contributions are welcome. Please open an issue to discuss a feature or report a problem before making substantial changes.
