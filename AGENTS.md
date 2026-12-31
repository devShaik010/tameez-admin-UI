# Tameez Admin UI

Use React, TypeScript, Vite and Refine headless. Use CLI-generated shadcn/ui components for all controls, tables, dialogs and layout, following https://ui.shadcn.com/docs. The theme is the official red theme, configured with semantic CSS variables in src/index.css.

Do not add Ant Design, another UI kit, custom animations or component CSS overrides. Use component variants/props and Tailwind for layout. Add components through the shadcn CLI; do not build replacement primitives.

Use the shared DataTable for every resource list, with server-controlled pagination/sorting/filtering. Forms use React Hook Form + Zod. Charts use the shadcn chart component. Keep API/auth providers separate from page components. Do not invent business data or endpoints.

The backend is in ../tameez-admin. Each repository has its own Dockerfile. Docker Compose lives in the backend repository. Follow the user's approval gate between implementation steps.

## Current user override
The user has explicitly authorized UI-only work across all admin screens now, skipping login/signup and deferring all backend work. Labeled, browser-local demo data is authorized for visual review. Do not modify the backend repository or present preview actions as real operations. Keep the manual/server-controlled table interface so the real API can be connected later.
