AlgoRythm Backend
=================

What this does
- Small Express API to manage VirtualBox VMs on the host and proxy OpenAI calls server-side.

Quick start (on the server/laptop where VirtualBox is installed):

1. Install Node.js (16+)
2. Copy `.env.example` to `.env` and set any values. Do NOT put OpenAI keys into a frontend.
3. Install dependencies and start:

```powershell
cd D:\Server\backend
npm install
npm start
```

Endpoints
- `GET /api/health` - health check
- `GET /api/v1/vms` - list VMs (uses `VBoxManage list vms`)
- `POST /api/v1/vms/create` - create VM from base: JSON { name, base }
- `POST /api/v1/vms/:name/start` - start VM
- `POST /api/v1/vms/:name/stop` - stop VM
- `POST /api/v1/ai` - proxy to OpenAI (server must have `OPENAI_API_KEY` env set)

Security
- Run this service on the host (not public) or behind Traefik / Cloudflare Tunnel.
- Keep `OPENAI_API_KEY` only on the server (or in Render secret when using Render private service).
