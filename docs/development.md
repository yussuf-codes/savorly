# Developing Savorly

[Quick start](../README.md#quick-start) · [Operations](operations.md)

For the full stack, use [Docker Compose](../docker-compose.yaml). For faster edits, run Vite and Flask on your machine. The commands below assume a POSIX shell, Python 3.12, Node.js 22.13 or newer, npm and Docker. Start each block from the repository root unless indicated.

## Install and test

The tests run without a live database. Flask accepts a mock collection through `create_app()`. The frontend uses Node’s built-in test runner and checks the same seed data that MongoDB imports.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r savorly_backend/requirements.txt -r savorly_backend/requirements-dev.txt
ruff check savorly_backend
python -m unittest discover -s savorly_backend -v
```

```sh
cd savorly_frontend
npm ci
npm run lint
npm test
npm run build
```

## Run local servers

### 1. Start a disposable database

This database has no authentication. Bind it to loopback only and use sample data. It runs separately from the Compose volumes.

```sh
docker run -d --rm --name savorly-dev-mongo -p 127.0.0.1:27017:27017 mongo:9.0
docker exec savorly-dev-mongo mongosh --quiet --eval 'db.adminCommand({ping: 1}).ok'
```

If MongoDB is still starting, repeat the second command until it prints `1`. Import the seed once.

```sh
docker exec -i savorly-dev-mongo mongoimport --db savorly_db --collection recipes --jsonArray < data/recipes.json
```

### 2. Start Flask

```sh
. .venv/bin/activate
MONGO_URI=mongodb://127.0.0.1:27017 python savorly_backend/app.py
```

Flask listens on <http://127.0.0.1:5000>. For a different MongoDB instance, pass a complete `MONGO_URI` with credentials already URL-encoded. The application reads `savorly_db.recipes`.

### 3. Start Vite in a second terminal

```sh
cd savorly_frontend
npm run dev
```

Open <http://127.0.0.1:5173>. Like Nginx, Vite proxies `/api/recipes` to Flask’s `/recipes` route. When finished, stop both servers with Ctrl+C and run `docker stop savorly-dev-mongo` to discard the local database.

## Change the recipe collection

1. Add an object to [data/recipes.json](../data/recipes.json) with a unique integer `id`, a nonempty `name`, and arrays of strings for `ingredients` and `instructions`. Keep existing IDs stable because bookmarks use them.
2. Optionally add a square WebP illustration under [src/dishes](../savorly_frontend/src/dishes/). Use the lowercase recipe name with spaces replaced by hyphens. For example, `Classic Pancakes` uses `classic-pancakes.webp`. A cooking pot appears when there is no matching image.
3. Run `npm test` in `savorly_frontend` and [try the new seed in a separate Compose project](operations.md#test-new-seed-data).

The [recipe browser](../savorly_frontend/src/app.jsx) loads the collection once. [Search](../savorly_frontend/src/recipes.js) matches every word across the recipe name and ingredients. [Saved recipes](../savorly_frontend/src/useSavedRecipes.js) use local storage. Checklist marks reset when you switch recipes or reload.

## Verify a Compose build

Use a fresh stack with the seed data. The smoke test requires Bash, curl and jq and detects the published port automatically.

```sh
docker compose up -d --build --wait
bash scripts/smoke-test.sh
bash scripts/scan.sh
```

The [smoke test](../scripts/smoke-test.sh) checks non-root users, the homepage, the health route, recipe order and contents. It also verifies that the API cannot delete documents or read another collection. The [Trivy scan](../scripts/scan.sh) reports high and critical vulnerabilities across all three images. Critical findings with an available fix fail the check.

[GitHub Actions](../.github/workflows/ci.yml) runs these checks on pull requests and pushes to `master`. [Dependabot](../.github/dependabot.yml) checks Docker, GitHub Actions, pip and npm weekly.
