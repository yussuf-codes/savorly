#!/bin/sh
set -eu

case "${1:-}" in
    mongod|-*)
        : "${MONGO_INITDB_ROOT_PASSWORD:?Set MONGO_ROOT_PASSWORD}"
        : "${MONGO_API_PASSWORD:?Set MONGO_API_PASSWORD}"
        if [ "$MONGO_API_PASSWORD" = "$MONGO_INITDB_ROOT_PASSWORD" ]; then
            echo "MONGO_API_PASSWORD must differ from MONGO_ROOT_PASSWORD" >&2
            exit 1
        fi
        ;;
esac

exec docker-entrypoint.sh "$@"
