# Running Savorly

[Quick start](../README.md#quick-start) · [Development](development.md)

Run Compose from the repository root. The [Compose file](../docker-compose.yaml) reads configuration from `.env`. Keep a backup of the credentials with your database backups.

## Configuration

| Variable | Purpose |
| --- | --- |
| `MONGO_ROOT_USER` | MongoDB administrator created during initialization. The default in the example is `admin`. |
| `MONGO_ROOT_PASSWORD` | Administrator password, available only to the database container. |
| `MONGO_API_PASSWORD` | Separate password for `savorly_api`, shared by MongoDB and Flask. |
| `SAVORLY_PORT` | Host port mapped to Nginx port 8080. Defaults to 80. |

For a new installation, `sh scripts/init-env.sh` creates a private `.env` file. It skips an existing file, including one with blank passwords. If you edit the file manually, use raw passwords and single-quote values containing `$` to prevent Compose interpolation. Flask encodes the password once when building the connection URI.

Set `SAVORLY_PORT=8088` to use <http://localhost:8088>, then run `docker compose up -d --wait`. Compose publishes the port on all host interfaces by default. The app serves plain HTTP and has no sign-in. Restrict network access or place it behind an authenticated TLS proxy before exposing it outside a trusted network.

## Diagnose a failed request

```sh
docker compose ps
docker compose port savorly_frontend 8080
docker compose logs --tail=80 savorly_backend savorly_database
curl -i http://localhost/api/health
```

Adjust the URL if you changed the published port.

| Symptom | What to check |
| --- | --- |
| The database exits immediately | Both passwords must be present and different. Check the database logs for a startup error. |
| Nginx returns `502` after a backend replacement | Nginx refreshes the service address through Docker DNS every ten seconds. Wait for a healthy backend, retry, then inspect frontend and backend logs if it persists. |
| Health returns `503` | MongoDB may be unavailable or the API account may lack read access. Verify the original root credentials and the API password before repairing the account. |
| Recipes load but bookmarks are gone | Bookmarks belong to the browser and origin. Changing host, scheme or port selects different local storage. |
| The homepage works but the recipe list is empty | Check `/api/recipes`. An empty array means the database answered successfully. Inspect the seed logs and volume in use. |

## Repair or rotate the API account

Use this procedure after a failed initialization on an older image, when upgrading a volume that predates the API account, or when changing the API password. MongoDB skips initialization scripts on existing volumes. Editing `.env` alone does not change stored credentials.

1. Keep the original `MONGO_ROOT_USER` and `MONGO_ROOT_PASSWORD`. Set the desired, distinct `MONGO_API_PASSWORD` in `.env`.
2. Recreate the database service with the updated environment and run the role setup as the existing administrator.
3. Start the rest of the stack with the same API password.

```sh
docker compose up -d --build --wait savorly_database
docker compose exec -T savorly_database mongosh --quiet --eval '
  db.getSiblingDB("admin").auth(process.env.MONGO_INITDB_ROOT_USERNAME, process.env.MONGO_INITDB_ROOT_PASSWORD)
  load("/docker-entrypoint-initdb.d/setup-api.js")
'
docker compose up -d --build --wait
```

[setup-api.js](../data/setup-api.js) creates or updates the role and user without reseeding the collection. Check `/api/health` for `{"database":"connected","status":"healthy"}`.

## Test new seed data

The first startup imports [recipes.json](../data/recipes.json) into an empty database. Rebuilding an image preserves existing volumes. To try a different seed, use a new Compose project name and a free port. The example assumes the name `savorly-seed-check` is unused.

```sh
SAVORLY_PORT=8089 docker compose -p savorly-seed-check up -d --build --wait
curl -fsS http://localhost:8089/api/recipes
docker compose -p savorly-seed-check down
```

`down` preserves that project's volumes. **Only for a disposable test project**, `docker compose -p savorly-seed-check down -v` permanently deletes its database and configuration volumes. Never use `-v` to fix an authentication issue.
