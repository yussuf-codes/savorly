#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

if [ -e .env ] || [ -L .env ]; then
    echo ".env already exists. Keeping your existing credentials."
    exit 0
fi

umask 077
set -C
root_password=$(openssl rand -hex 24)
api_password=$(openssl rand -hex 24)
cat > .env <<ENV
MONGO_ROOT_USER=admin
MONGO_ROOT_PASSWORD=$root_password
MONGO_API_PASSWORD=$api_password
SAVORLY_PORT=80
ENV
echo "Created .env with separate MongoDB passwords."
