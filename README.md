# Tameez Admin UI

React, TypeScript, Vite and Refine headless with CLI-generated shadcn/ui controls and the official red theme. The admin backend is the adjacent `tameez-admin` repository. No customer website changes are needed.

## Run

From `tameez-admin`, configure backend `.env` and run `docker compose up --build -d`. Open http://localhost:8081. Nginx serves the UI and proxies `/api` to FastAPI. For local frontend development, run `npm ci && npm run dev` here; Vite proxies `/api` to localhost:8000. Never put credentials in `VITE_` variables.

Sign in with the configured admin email and password. The default **admin / admin** seed is local development only. JWTs are held in session storage and attached to API requests. All admin routes require a session.

The dashboard shows backend metrics and verified sales. Categories and products support add, edit and visibility changes. Product images upload to Cloudinary when backend credentials are configured. Stock has on-hand/threshold context, stock in/out/correction, confirmation and movement history. Order detail shows progress, allowed actions, stock impact and status events. Payments show PayU references and verified events; the UI does not initiate a transaction. Shipments support manual courier/tracking and delivery updates; the backend confines optional Delhivery booking to staging. Seed orders and pending payments are samples, not actual sales.

Every resource list uses the shared TanStack `DataTable` with server pagination, sorting and filters. Forms use React Hook Form and Zod. Charts use the shadcn chart component. API calls live in `src/lib/api.ts` and the Refine provider in `src/providers/data-provider.ts`.

```sh
npm run check
npm run test:e2e
```

Playwright uses the local Vite server and running backend. The backend repository owns Compose, migrations and provider configuration.
