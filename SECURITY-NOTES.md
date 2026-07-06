# Security Notes

## Protections in place

- No hardcoded API secrets: credentials are loaded only from environment variables.
- `.env` is gitignored and `.env.example` is provided for local setup.
- Explicit CORS allowlist is enforced from `CORS_ORIGINS` (no wildcard origin).
- `helmet` applies secure HTTP headers.
- Global API rate-limiting is enabled on `/api/*` and stricter rate-limiting is applied on `/api/assistant`.
- `/api/assistant` validates payload shape and bounds with `zod`.
- Input sanitization strips unsafe angle brackets and normalizes whitespace.
- Nested request context is recursively sanitized and bounded to prevent oversized arbitrary payloads.

## Operational assumptions

- Mock mode is default and deterministic for demos.
- OpenAI/Anthropic modes currently keep a safe fallback to mock mode when keys are missing.
- This project intentionally avoids storing PII and does not persist data beyond in-memory process state.
