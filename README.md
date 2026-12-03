# Savorly

**Simple recipes, made easy.**

Savorly is a **three-tier Dockerized recipe application** built with React, Nginx, Flask, and MongoDB. Docker Compose runs the presentation, application, and data tiers, while separate Docker networks control how the services communicate.

## Features

- Browse a collection of recipes.
- View ingredients and cooking instructions for each recipe.
- Retrieve recipe data through a Flask REST API.
- Persist recipe data in MongoDB using Docker volumes.
- Initialize the database from a JSON seed file.
- Keep the backend and database off publicly published host ports.

## Architecture

Savorly uses a three-tier architecture:

1. **Presentation tier** — React provides the user interface, while Nginx serves the built frontend and reverse-proxies API requests.
2. **Application tier** — Flask, served by Gunicorn, exposes the REST API and communicates with MongoDB.
3. **Data tier** — MongoDB stores recipe documents in a persistent database volume.

```mermaid
flowchart TB
    browser([User's browser])

    subgraph presentation["PRESENTATION TIER"]
        frontend["Nginx + React<br/>Serves the frontend<br/>Publishes port 80"]
    end

    subgraph application["APPLICATION TIER"]
        backend["Flask REST API<br/>Gunicorn · port 5000"]
    end

    subgraph data["DATA TIER"]
        database[("MongoDB<br/>recipe_db · recipes")]
    end

    browser -->|HTTP| frontend
    frontend -->|"/api/* · reverse proxy"| backend
    backend -->|MongoDB connection| database
```

### Docker networks

| Network | Connected services | Purpose |
|---|---|---|
| `frontend_backend` | `frontend`, `backend` | Allows Nginx to forward API requests to Flask. |
| `backend_database` | `backend`, `database` | Allows Flask to access MongoDB. This is an internal Docker network. |

Only the frontend publishes a host port (`80:80`). The backend's port `5000` and MongoDB's port `27017` are not published to the host. The backend is attached to both networks; the frontend and database are each attached to only their respective network.

When the browser requests `/api/recipes`, Nginx forwards the request to `backend:5000/recipes`. Docker Compose service-name DNS is used for container-to-container communication; container IP addresses are not hardcoded.

## Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React, Vite | Renders the recipe collection and recipe details. |
| Web server / reverse proxy | Nginx | Serves the production frontend build and proxies `/api/` requests. |
| Backend | Python, Flask, Gunicorn | Provides the recipe and health API endpoints. |
| Database | MongoDB | Stores recipe documents. |
| Containerization | Docker | Packages the application services into images. |
| Orchestration | Docker Compose | Builds and runs services, networks, and persistent volumes. |

## Project structure

```text
.
├── assets/
│   └── architecture.png       # Architecture illustration
├── backend/
│   ├── app.py                 # Flask API
│   ├── Dockerfile             # Backend image
│   └── requirements.txt       # Python dependencies
├── data/
│   ├── init-mongo.sh          # Imports initial recipe data
│   └── recipes.json           # Recipe seed data
├── frontend/
│   ├── src/
│   │   ├── app.jsx            # React application
│   │   ├── main.jsx           # React entry point
│   │   └── style.css          # Application styles
│   ├── Dockerfile             # Multi-stage frontend image build
│   ├── nginx.conf             # Nginx and API proxy configuration
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yaml
└── .gitignore
```

## Prerequisites

- Docker Engine
- Docker Compose v2 (`docker compose`)

## Configuration

Create a `.env` file in the project root, alongside `docker-compose.yaml`:

```env
MONGO_ROOT_USER=admin
MONGO_ROOT_PASSWORD=replace_with_a_strong_password
```

Replace the example password with a strong, unique value. The root `.gitignore` excludes `.env`; never commit real credentials to the repository.

Docker Compose uses these variables to initialize MongoDB and build the backend's `MONGO_URI` connection string. If the password contains characters reserved in a URI, URL-encode them before using the password in the connection string.

## Run with Docker Compose

Build the images and start the application from the project root:

```bash
docker compose up -d --build
```

Check the running services:

```bash
docker compose ps
```

Open the application:

```text
http://localhost/
```

For an EC2 deployment, use the instance's public IP address or public DNS name. Configure the EC2 security group to allow inbound TCP traffic on port `80`; restrict SSH access to trusted source IP addresses. HTTPS/TLS is not configured in this project.

## API endpoints

The browser sends API requests to Nginx. Nginx removes the `/api/` prefix before forwarding the request to Flask.

| Public endpoint | Flask route | Method | Description |
|---|---|---|---|
| `/api/recipes` | `/recipes` | `GET` | Returns all recipes as JSON. |
| `/api/health` | `/health` | `GET` | Checks connectivity to MongoDB. |

The Flask routes are available to services on the Docker network; the backend is not published directly on the host.

Test the endpoints from the Docker host:

```bash
curl http://localhost/api/recipes
curl http://localhost/api/health
```

## Database initialization and persistence

The MongoDB service mounts `data/recipes.json` and `data/init-mongo.sh` into the MongoDB initialization directory. When MongoDB initializes an empty data directory for the first time, the script imports the JSON array into the `recipe_db.recipes` collection using `mongoimport`.

MongoDB data is stored in two named Docker volumes:

| Volume | Container path |
|---|---|
| `data` | `/data/db` |
| `config` | `/data/configdb` |

Stopping or recreating containers does not normally remove these named volumes. The initialization script is not a recurring synchronization process: changing `data/recipes.json` after MongoDB has initialized does not automatically update the existing collection.

To stop the application while preserving database data:

```bash
docker compose down
```

> [!WARNING]
> The following command removes the Compose volumes, including the persisted MongoDB data and configuration:
>
> ```bash
> docker compose down -v
> ```

## Useful commands

```bash
# Build and start all services
docker compose up -d --build

# Show service status
docker compose ps

# Follow logs for all services
docker compose logs -f

# Follow logs for an individual service
docker compose logs -f frontend
docker compose logs -f backend
docker compose logs -f database

# Restart services
docker compose restart

# Stop containers and remove project networks (keeps named volumes)
docker compose down

# Rebuild and recreate only the frontend
docker compose up -d --build frontend
```
