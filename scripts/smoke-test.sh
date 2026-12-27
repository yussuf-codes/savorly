#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

for service in savorly_database savorly_backend savorly_frontend; do
    uid=$(docker compose exec -T "$service" id -u)
    [[ "$uid" =~ ^[1-9][0-9]*$ ]]
done

address=$(docker compose port savorly_frontend 8080)
base_url="http://127.0.0.1:${address##*:}"
curl -fsS "$base_url/" | grep -q 'id="root"'
curl -fsS "$base_url/api/health" | jq -e '.database == "connected"'
curl -fsS "$base_url/api/recipes" |
    jq -e --slurpfile expected data/recipes.json '. == ($expected[0] | sort_by(.id))'

docker compose exec -T savorly_backend python - <<'PY'
import os
from pymongo.errors import OperationFailure
from app import open_database

assert not any(name.startswith(("MONGO_ROOT_", "MONGO_INITDB_ROOT_")) for name in os.environ)
db = open_database()
assert db.recipes.find_one()
for operation in (
    lambda: db.recipes.delete_one({"_id": "ci-nonexistent"}),
    lambda: db.other.find_one(),
):
    try:
        operation()
    except OperationFailure as error:
        if error.code != 13:  # Unauthorized
            raise
    else:
        raise AssertionError("API user has excessive privileges")
PY
