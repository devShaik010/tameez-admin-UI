# Work status — 31 December 2026

The admin UI now signs in against FastAPI and uses the authenticated data provider for dashboard, categories, products, stock, orders, payments and shipments. Browser-only preview state and reset controls have been removed. Lists remain manually server controlled. Task-specific stock and order confirmations show quantity and reservation effects; payment details show references and verified callback events; shipment forms guide courier, tracking and status updates.

Run the adjacent backend Compose stack, then open http://localhost:8081. Backend `.env` holds all secrets. External PayU, Delhivery and Cloudinary actions depend on the settings listed in the backend WORK_STATUS.md.
