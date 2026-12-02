# Kora Chef Recipe API on Azure Container Apps

A Node.js recipe API built into a container image with ACR Tasks, stored in a private Azure Container Registry, and run on Azure Container Apps with a public HTTPS endpoint, scale to zero, and a canary release from v1 to v2.

📝 **Full write-up:** [Read the article on dev.to](https://dev.to/rahimah_dev/shipping-a-nodejs-api-to-azure-container-apps-cloud-builds-passwordless-pulls-scale-to-zero-and-1onh)

## Architecture

```text
server.js + Dockerfile
        │
        ▼
ACR Tasks (cloud build, no local Docker)
        │
        ▼
Azure Container Registry ── recipe-api:v1, recipe-api:v2
        │  (pulled with a system-assigned managed identity, AcrPull role, no registry password)
        ▼
Azure Container Apps ── environment: kora-ai-env
   ├── revision recipe-api--v1
   └── revision recipe-api--v2
        • external HTTPS ingress on port 8080
        • 0 to 5 replicas (scales to zero when idle)
        • canary: v1 80% / v2 20%, then v2 100%
```

## What's in it

- **Private registry:** Azure Container Registry (Basic tier).
- **Cloud builds:** `az acr build` builds and pushes the image inside Azure.
- **Passwordless image pull:** the container app pulls from ACR with its system-assigned managed identity.
- **Scale to zero:** `--min-replicas 0 --max-replicas 5`. Nothing runs, and nothing is billed for compute, when there's no traffic.
- **Canary release:** multiple revision mode, with traffic weights moved from 80/20 to 0/100. v1 stays deployed at 0% for an instant rollback.
- **Non-root container:** the image runs as the unprivileged `node` user.
- **Repeatable deploy:** `deploy.sh` recreates the whole setup with one command.

## The API

A small Node.js API with no dependencies. It listens on port `8080` (or the `PORT` environment variable) and returns JSON.

| Method | Path | Returns |
| --- | --- | --- |
| `GET` | `/` | App name, version and example paths |
| `GET` | `/health` | Health check with the running version |
| `GET` | `/recipes` | Every recipe |
| `GET` | `/recipes?q=spicy` | Recipes whose name or tags match the search word |
| `GET` | `/recipes/5` | One recipe by id (v2); unknown ids return `404` |

## Run it locally

With Node.js 20 or later:

```sh
cd recipe-api
npm start
```

In another terminal:

```sh
curl http://localhost:8080/health
curl "http://localhost:8080/recipes?q=spicy"
```

Or with Docker:

```sh
docker build -t recipe-api:local ./recipe-api
docker run --rm -p 8080:8080 recipe-api:local
```

## Deploy to Azure

Requirements: an Azure subscription, the Azure CLI signed in, and Bash (Azure Cloud Shell, WSL or Git Bash).

Registry names are global across Azure, so set your own name in the `ACR=` line at the top of `deploy.sh` first.

```sh
az login
az account set --subscription "<subscription-id-or-name>"
bash deploy.sh
```

`deploy.sh` prints the app's public address. Then check it:

```sh
curl https://<app-address>/health
curl "https://<app-address>/recipes?q=spicy"
az containerapp revision list -g rg-kora-ai -n recipe-api -o table
```

> **Note:** `deploy.sh` builds both the `v1` and `v2` tags from the current `recipe-api` folder, which contains the v2 code. It replays the release steps, but on a fresh run both tags hold the same code.

## Release strategy

The v2 release used a canary:

```sh
# send 20% of traffic to v2
az containerapp ingress traffic set -g rg-kora-ai -n recipe-api \
  --revision-weight recipe-api--v1=80 recipe-api--v2=20

# v2 healthy: move all traffic to it
az containerapp ingress traffic set -g rg-kora-ai -n recipe-api \
  --revision-weight recipe-api--v1=0 recipe-api--v2=100
```

Rolling back is the same command with the weights swapped.

## Layout

```text
.
├── deploy.sh
├── README.md
└── recipe-api/
    ├── .dockerignore
    ├── Dockerfile
    ├── package.json
    └── server.js
```

## Clean up

Azure resources cost money while they exist. Delete everything with:

```sh
az group delete -n rg-kora-ai --yes --no-wait
```

## Author

**Rahimah Sulayman**: [GitHub](https://github.com/rahimahisah17) · [dev.to](https://dev.to/rahimah_dev)
