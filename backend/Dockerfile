# ---- base: FrankenPHP (Caddy + PHP 8.4) with the extensions we need ----
FROM dunglas/frankenphp:1-php8.4 AS base

RUN install-php-extensions pdo_pgsql opcache zip

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# An unprivileged port: the prod image runs as non-root without any capability.
ENV SERVER_NAME=:8080 \
    COMPOSER_ALLOW_SUPERUSER=1

WORKDIR /app

COPY docker/entrypoint.sh /usr/local/bin/app-entrypoint
RUN chmod +x /usr/local/bin/app-entrypoint

ENTRYPOINT ["app-entrypoint"]
CMD ["--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]

# ---- dev: code is bind-mounted (compose.dev.yaml) ----
FROM base AS dev

ENV APP_ENV=dev

# ---- prod: code and vendor/ baked into the image (compose.yaml) ----
FROM base AS prod

ENV APP_ENV=prod

RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php/app.prod.ini "$PHP_INI_DIR/conf.d/zz-app.prod.ini"

COPY composer.json composer.lock symfony.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-progress --no-interaction

COPY . .
# dump-env compiles .env into .env.local.php, so .env is not parsed on every request;
# real environment variables (compose) still take precedence.
RUN rm -f .env.local \
    && composer dump-autoload --no-dev --classmap-authoritative \
    && composer dump-env prod \
    && bin/console cache:clear --no-warmup \
    && bin/console cache:warmup \
    && bin/console assets:install public

# Run as a non-root user without capabilities (FrankenPHP's documented setup for ports
# above 1024 — file capabilities are ignored under no-new-privileges and some rootless
# Dockers): it writes only to var/ and Caddy's data/config dirs; the code stays
# root-owned, i.e. read-only for the server.
RUN useradd --no-create-home --shell /usr/sbin/nologin app \
    && setcap -r /usr/local/bin/frankenphp \
    && chown -R app:app /config/caddy /data/caddy var

USER app
