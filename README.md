# Savorly

A small recipe collection app, built as a containerized three-tier stack with React, Flask, MongoDB and Docker Compose.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Nginx](https://img.shields.io/badge/Nginx-reverse_proxy-009639?logo=nginx&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-API-000000?logo=flask&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-9.0-47A248?logo=mongodb&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

![Savorly showing the recipe list and the details of a selected recipe](docs/screenshot.png)

## Features

**Application**

- Browse a collection of 10 seeded recipes.
- Select a recipe to see its ingredients and step-by-step instructions.
- Clear loading, error and empty states.

**Infrastructure**

- One command starts the whole stack.
- **Network segmentation:** the frontend has no network path to the database, which sits on an internal-only network.
- **Single entry point:** only Nginx publishes a port. API calls are proxied through `/api/`.
- **Health-gated startup:** the backend waits for a healthy database, and the frontend waits for a healthy backend.
- **Multi-stage frontend build:** Node builds the app, and the final image ships only Nginx and static files.
- **Persistent data** in named volumes, seeded automatically on first run.
- **Configuration through environment variables**, with `.env` kept out of Git.

## Architecture

![Savorly architecture: browser to Nginx to Flask to MongoDB across two Docker networks](docs/architecture.svg)

| Service    | Technology                     | Networks                              | Port            |
|------------|--------------------------------|---------------------------------------|-----------------|
| `frontend` | React (Vite build) on Nginx    | `frontend_backend`                    | `80`, published |
| `backend`  | Flask on Gunicorn              | `frontend_backend`, `backend_database`| `5000`, internal|
| `database` | MongoDB 9.0                    | `backend_database`                    | `27017`, internal|

**Request flow**

1. The browser loads the React app from Nginx.
2. The app requests `/api/recipes`.
3. Nginx strips the `/api/` prefix and forwards the request to `backend:5000/recipes`.
4. Flask reads the `recipes` collection and returns JSON.

## Quick start

**Requirements:** Docker with the Compose plugin, and port 80 free.

```bash
git clone https://github.com/yussuf-codes/savorly.git
cd savorly
cp .env.example .env      # then set your own password
docker compose up -d --build
```

Open <http://localhost>.

```bash
docker compose ps         # service status and health
docker compose logs -f    # follow logs
docker compose down       # stop, keep data
docker compose down -v    # stop and delete the database volumes
```

## Configuration

| Variable              | Description           |
|-----------------------|-----------------------|
| `MONGO_ROOT_USER`     | MongoDB root username |
| `MONGO_ROOT_PASSWORD` | MongoDB root password |

Both values are inserted directly into the MongoDB connection URI, so avoid characters such as `@ : / ? # %` unless you percent-encode them.

## API

| Method | Path (through Nginx) | Description                        |
|--------|----------------------|------------------------------------|
| `GET`  | `/api/recipes`       | Returns all recipes                |
| `GET`  | `/api/health`        | Returns `200` if the database responds, otherwise `503` |

Example recipe (shortened):

```json
{
  "id": 1,
  "name": "Chicken Alfredo Pasta",
  "ingredients": ["200g fettuccine pasta", "200g chicken breast"],
  "instructions": ["Boil the pasta in salted water until al dente."]
}
```

## Local development

To run the services outside Compose, you need Python 3.12, Node.js 22.13 or newer, and Docker for MongoDB.

```bash
# 1. MongoDB, without authentication and reachable from this machine only
docker run -d --name savorly-mongo -p 127.0.0.1:27017:27017 \
  -v "$PWD/data:/seed:ro" mongo:9.0
# wait a few seconds for it to start, then seed it
docker exec savorly-mongo mongoimport --db recipe_db --collection recipes \
  --file /seed/recipes.json --jsonArray

# 2. Backend on :5000
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
MONGO_URI=mongodb://localhost:27017 python app.py

# 3. Frontend on :5173 (second terminal, from the repository root)
cd frontend
npm ci
npm run dev
```

The Vite dev server proxies `/api` to `localhost:5000`, matching the Nginx behavior.

## Project structure

```text
.
├── backend/              # Flask API and its Dockerfile
├── frontend/             # React app, Nginx config and Dockerfile
├── data/
│   ├── recipes.json      # Seed data
│   └── init-mongo.sh     # Imports the seed data on first run
├── docs/                 # Diagram and screenshot
├── docker-compose.yaml
└── .env.example
```

## Troubleshooting

- **Changes to `recipes.json` don't appear.** Seeding only runs on an empty database. Run `docker compose down -v`, then `docker compose up -d`. This deletes existing data.
- **Authentication fails after changing `.env`.** MongoDB creates the root user only on first initialization. Reset the volumes as above.
- **Port 80 is already in use.** Change the frontend mapping to `"8080:80"` and open <http://localhost:8080>.

## Possible improvements

- Run the application containers as non-root users.
- Give the API its own least-privilege database user instead of root.
- Pin base image and Python dependency versions.
- Add a frontend healthcheck.
- Add CI to lint, build and scan the images.
- Add automated tests for the API.
