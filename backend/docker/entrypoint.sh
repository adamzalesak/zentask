#!/bin/sh
set -e

# Dev (bind mount): install dependencies on first start.
if [ ! -f vendor/autoload.php ]; then
    composer install --no-interaction --no-progress
fi

# Wait for the database (max 60 s).
tries=0
until bin/console dbal:run-sql -q "SELECT 1" >/dev/null 2>&1; do
    tries=$((tries + 1))
    if [ "$tries" -ge 60 ]; then
        echo "Database is not reachable after 60 s" >&2
        bin/console dbal:run-sql "SELECT 1"
        exit 1
    fi
    sleep 1
done

# Invalid configuration stops the container here instead of failing requests later.
bin/console app:config:check

bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration

exec docker-php-entrypoint "$@"
