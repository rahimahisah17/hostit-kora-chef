# HostIt: Put an AI recipe API live on Azure Container Apps

My solution to the HostIt challenge (AI-200 challenge 1, SKILL.SCH).

Create a private registry, build the image in the cloud with ACR Tasks, run it on Container Apps with a public HTTPS address, let it scale to zero, release v2 as a canary and read its logs.

## Architecture

Node.js recipe API (server.js) -> Dockerfile -> ACR Tasks -> Azure Container Registry (recipe-api:v1, v2) -> Azure Container Apps (canary v1 80% / v2 20%, then v2 100%, 0-5 replicas, HTTPS)

## The API

A small Node.js API with no dependencies. It listens on port `8080` (or the `PORT` environment variable) and answers JSON.

| Method | Path | What it returns |
| --- | --- | --- |
| `GET` | `/` | The app name, its version and example paths |
| `GET` | `/health` | A health check |
| `GET` | `/recipes` | Every recipe |
| `GET` | `/recipes?q=spicy` | Recipes whose name or tags contain the search word |
| `GET` | `/recipes/5` | One recipe by id (v2 only); unknown ids return 404 |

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

Or in Docker:

```sh
docker build -t recipe-api:local ./recipe-api
docker run --rm -p 8080:8080 recipe-api:local
```

## Check the deployed app

`deploy.sh` prints the app's public address. Then:

```sh
curl https://<app-address>/health
curl "https://<app-address>/recipes?q=spicy"
az containerapp revision list -g rg-kora-ai -n recipe-api -o table
```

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

## Azure services used

- Azure Container Registry
- ACR Tasks (cloud builds)
- Azure Container Apps (managed identity pull, revisions, canary traffic split)
- Scale to zero
- System logs

## Deploy it

Requirements: an Azure subscription, the Azure CLI signed in (`az login`), and Bash (Azure Cloud Shell, WSL or Git Bash). Registry names are global: set your own name in the `ACR=` line at the top of `deploy.sh`.

```sh
az login
az account set --subscription "<subscription-id-or-name>"
bash deploy.sh
```

## Clean up

Azure resources cost money while they exist. Delete everything when you are done:

```sh
az group delete -n rg-kora-ai --yes --no-wait
```

## Proof

Add a screenshot of your resources in the Azure portal (or of the running app), and a link to your badge.
