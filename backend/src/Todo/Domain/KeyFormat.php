<?php

declare(strict_types=1);

namespace App\Todo\Domain;

/**
 * Todo key configuration (ADR 0005): `TODO_KEY_PREFIX` and `TODO_KEY_DIGITS`.
 * Validated when the service is built; the container entrypoint builds it at start
 * (`app:config:check`), so bad config stops the container instead of failing every create.
 */
final readonly class KeyFormat
{
    public function __construct(
        public string $prefix,
        public int $digits,
    ) {
        if (1 !== preg_match('/^[A-Z]{1,10}$/', $prefix)) {
            throw new \InvalidArgumentException(\sprintf('TODO_KEY_PREFIX must be 1–10 uppercase letters A–Z, "%s" given.', $prefix));
        }
        // The number columns are INT (at most 10 digits), so more could never be filled.
        if ($digits < 1 || $digits > 10) {
            throw new \InvalidArgumentException(\sprintf('TODO_KEY_DIGITS must be between 1 and 10, %d given.', $digits));
        }
    }
}
