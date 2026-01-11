# Create a small k3d (k3s-in-docker) cluster for app and model deployments
# Requires: Docker, k3d (https://k3d.io)

param(
  [string]$clusterName = 'algocluster',
  [int]$servers = 1,
  [int]$agents = 1
)

if (-not (Get-Command k3d -ErrorAction SilentlyContinue)) {
  Write-Output 'k3d not found. Install from https://k3d.io and re-run this script.'
  exit 1
}

k3d cluster create $clusterName --servers $servers --agents $agents --api-port 6443 -p "80:80@loadbalancer" -p "443:443@loadbalancer"

Write-Output "Cluster '$clusterName' created. Use 'kubectl --context k3d-$clusterName get nodes' to verify."
