AlgoRythm Dashboard (React)
================================

This is a minimal React dashboard scaffold intended to be deployed to Render (static site).

Local dev

```bash
cd D:/Server/dashboard
npm install
npm run dev
```

Build for Render (static):

```bash
npm run build
# Deploy the `dist` folder to Render as a static site
```

Notes
- The frontend expects API routes under `/api/*` to be proxied to your backend. When deploying the frontend to Render as a static site, configure a Render service or a reverse proxy to forward `/api` requests to your backend server running on your laptop (or run the backend on Render as a private service).

- The dashboard supports a simple admin API key. Set `ADMIN_API_KEY` in `D:\Server\backend\.env` and enter the same key in the top `API Key` field in the dashboard (stored in `sessionStorage` for dev). The frontend will send the key as `x-api-key` on protected requests.

