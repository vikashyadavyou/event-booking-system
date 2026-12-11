# Gather frontend

A React + TypeScript + Vite frontend for the existing Event Booking System backend. No backend or database is included.

## Run locally

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend API's externally reachable base URL (default `http://localhost:4000/api/v1`).
3. Start the backend separately, configure its CORS allowed origin to match the frontend's origin, and run `npm run dev -- --port 3000`.
4. Run `npm run build` for the production bundle. Configure your static host to serve `index.html` for client-side routes.

The backend issues bearer JWTs. The frontend stores the token in localStorage to support reloads; this exposes it to injected scripts, so deploy with appropriate XSS defenses and a restrictive Content Security Policy. Logging out removes the local token but cannot revoke the server token. The server enforces all permissions and booking rules. Admin accounts must be provisioned through the backend.

The backend has no event image, category, currency, profile-editing, or server-side price-filter fields. Prices are displayed in INR by the agreed assumption; price filtering fetches all matching result pages and may be slow for large catalogues. API integration requires a reachable backend and has not been validated merely by running the frontend.
