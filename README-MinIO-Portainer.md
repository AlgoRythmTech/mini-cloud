AlgoRythm Server - MinIO + Portainer

What I deployed:
- MinIO (S3-compatible object storage)
  - Access: http://<laptop-ip>:9000
  - Console: http://<laptop-ip>:9001
  - Default credentials: username `algoadmin`, password `ChangeMe123!` (change immediately)
- Portainer (Docker management UI)
  - Access: https://<laptop-ip>:9443

How to start the services (from PowerShell):

```powershell
cd D:\Server\docker
docker compose up -d
```

Notes / next steps:
- Expose services to internet: configure router port forwarding for 80/443/9000/9001/9443 or use a tunnel (cloudflared/ngrok). For TLS, use Traefik/Caddy with Let's Encrypt or Cloudflare Tunnel.
- For VMs: install VirtualBox or use WSL2 + k3d for lightweight k8s clusters; with only 6GB RAM, run small VMs or use containers where possible.
- Replace default MinIO credentials and create a bucket for your apps.
- Back up `D:\Server\minio` to the 1TB HDD for redundancy.

Next additions I deployed:
- Traefik reverse proxy (routes services by subdomain and handles TLS)
- Gitea (git hosting) at `git.{your-domain}`
- Woodpecker CI at `ci.{your-domain}`

To apply the full stack now:

```powershell
cd D:\Server\docker
docker compose up -d
```

Create a small k3d cluster for Kubernetes-style deployments (requires `k3d`):

```powershell
cd D:\Server
.\create_k3d_cluster.ps1
```

Notes:
- Update `D:\Server\docker\.env` and set `DOMAIN` to a domain you control pointing to your public IP (or use Cloudflare Tunnel). Traefik issues Let's Encrypt certificates for that domain.
- If you cannot set DNS or port-forwarding, we can use Cloudflare Tunnel or `cloudflared` to expose services securely without router changes.

VM management and browser access:
- I added Apache Guacamole (`console.<your-domain>`) to provide web SSH/RDP/VNC access to your VMs and hosts.
- I added `phpVirtualBox` at `vbox.<your-domain>` to create/manage VirtualBox VMs via a web UI. phpVirtualBox connects to the VirtualBox web service (`vboxwebsrv`) running on the host.

VirtualBox setup (must run on host as Administrator):

```powershell
cd D:\Server
.
\install_virtualbox.ps1
```

After VirtualBox and `vboxwebsrv` are running:
- phpVirtualBox will connect to `vboxwebsrv` on port `18083` and you can create VMs via the web UI.
- Use Guacamole to connect to VM IPs (SSH for Linux, RDP for Windows) from the browser.

Security note:
- Before exposing to the internet, secure Guacamole and phpVirtualBox with strong credentials and consider restricting access via VPN or Cloudflare Tunnel.

Commands to create a test bucket using mc (MinIO client):

```powershell
# Install mc from https://min.io/download#/windows
mc alias set myminio http://localhost:9000 algoadmin ChangeMe123!
mc mb myminio/algorhythm-startup
mc ls myminio
```
