# Savorly

[![CI](https://github.com/yussuf-codes/savorly/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/yussuf-codes/savorly/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)

Savorly is a self-hosted recipe book with ten illustrated dishes. Search by ingredient, save favorites in your browser, check off ingredients as you cook, or print a recipe.

[Quick start](#quick-start) · [Architecture](#architecture) · [API](#api) · [Development](docs/development.md) · [Troubleshooting](#troubleshooting)

## Quick start

Install Docker with the Compose plugin. The setup script uses a POSIX shell and OpenSSL to generate two random passwords. For manual setup, copy [`.env.example`](.env.example) to `.env` and set two different passwords.

```sh
git clone https://github.com/yussuf-codes/savorly.git
cd savorly
sh scripts/init-env.sh
docker compose up -d --build --wait
```

Open **<http://localhost>**. If port 80 is busy, set `SAVORLY_PORT=8088` in `.env` before starting and open <http://localhost:8088>.

Try searching for `garlic parmesan` to find Chicken Alfredo Pasta. **Save recipe** stores the recipe ID in this browser. Use **Saved** to switch between your bookmarks and the full collection.

![Savorly showing ten recipes, the ingredient checklist and six steps for Chicken Alfredo Pasta](docs/screenshot.png)

## Run and maintain the stack

Run these commands from the repository root. The setup script leaves an existing `.env` untouched. Keep that file private and retain the original root credentials for existing volumes.

| Task | Command |
| --- | --- |
| Check service health | `docker compose ps` |
| Follow API logs | `docker compose logs -f savorly_backend` |
| Verify a fresh installation | `bash scripts/smoke-test.sh` |
| Stop the stack and keep the database | `docker compose down` |
| Start again after code changes | `docker compose up -d --build --wait` |

The smoke test needs Bash, curl and jq. It compares the database with the original seed. See the [operations guide](docs/operations.md) for configuration, password rotation and volume recovery.

## Architecture

![A browser reaches Nginx, which forwards API requests to Flask. Flask reads MongoDB using the collection-scoped savorly_api account.](docs/architecture.svg)

Only Nginx publishes a host port. All three containers run as non-root users. Compose starts each service after its dependency passes its health check.

| Compose service | Responsibility | Container port |
| --- | --- | --- |
| `savorly_frontend` | Nginx serves the React build and strips `/api` before proxying to Flask. | `8080` |
| `savorly_backend` | Gunicorn runs Flask with two workers and four threads per worker. | `5000` |
| `savorly_database` | MongoDB persists recipes and accounts on an internal Docker network. | `27017` |

On an empty volume, MongoDB [imports the recipes](data/init-mongo.sh) and [creates the API account](data/setup-api.js). Its `recipeReader` role grants only `find` on `savorly_db.recipes`. The backend receives only the API password. The frontend has no direct network path to MongoDB.

## API

Both endpoints return JSON through Nginx. Use the configured host port if you changed it.

| Request | Success | Database unavailable |
| --- | --- | --- |
| `GET /api/health` | `200` when the API can read the collection, even if empty | `503` with `"database": "disconnected"` |
| `GET /api/recipes` | `200` with an array ordered by numeric `id`, or `[]` | `503` with an `error` message |

```sh
curl -fsS http://localhost/api/health
curl -fsS http://localhost/api/recipes
```

Each [recipe](data/recipes.json) has an integer `id`, a `name`, and two lists of strings, `ingredients` and `instructions`. Search and bookmarks run in the browser.

## Development

| Directory | What lives here |
| --- | --- |
| [savorly_frontend/](savorly_frontend/) | React components, illustrations, search logic, tests and Nginx |
| [savorly_backend/](savorly_backend/) | Flask application factory, MongoDB client and API tests |
| [data/](data/) | Database entrypoint, seed data and read-only role setup |
| [scripts/](scripts/) | Environment setup, smoke checks and image scanning |
| [.github/](.github/) | GitHub Actions and Dependabot configuration |

The [development guide](docs/development.md) covers local servers, tests and adding recipes. [CI](.github/workflows/ci.yml) runs on pull requests and pushes to `master`. It checks both applications, builds and starts the stack, tests database permissions and scans the images with Trivy.

## Troubleshooting

- **Matching passwords on first start.** Set a different `MONGO_API_PASSWORD` and rerun `docker compose up -d --build --wait`. The entrypoint checks credentials before initialization.
- **Recipes exist but the API user is missing.** Older failed starts can leave a partially initialized volume. [Repair the account without deleting data](docs/operations.md#repair-or-rotate-the-api-account).
- **The app cannot load recipes.** Check [service health and logs](docs/operations.md#diagnose-a-failed-request), then use **Try again**.
- **Seed changes are missing.** MongoDB imports the file only on first startup. [Test changes in a separate volume](docs/operations.md#test-new-seed-data).

## License

[Apache License 2.0](LICENSE). The bundled fonts use the [SIL Open Font License](savorly_frontend/public/font-licenses.txt).
