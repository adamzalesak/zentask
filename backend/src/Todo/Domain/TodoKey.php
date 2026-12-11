<?php

declare(strict_types=1);

namespace App\Todo\Domain;

/**
 * A Jira-like key: prefix + number zero-padded to the configured digits. Longer
 * numbers are never truncated (ZEN100000) — uniqueness beats cosmetics (ADR 0005).
 */
final readonly class TodoKey
{
    /**
     * What a key in a URL may look like (letters and digits). Anything else — e.g. a NUL
     * that PostgreSQL would cut off — is a 404 before any lookup.
     */
    public const ROUTE_REQUIREMENT = '[A-Za-z0-9]{1,32}';

    /** The same rule, anchored, for the OpenAPI path parameter (JSON Schema is unanchored). */
    public const PATTERN = '^'.self::ROUTE_REQUIREMENT.'$';

    private function __construct(private string $value)
    {
    }

    public static function create(KeyFormat $format, int $number): self
    {
        if ($number < 1) {
            throw new \InvalidArgumentException(\sprintf('Todo numbers start at 1, %d given.', $number));
        }

        return new self($format->prefix.str_pad((string) $number, $format->digits, '0', \STR_PAD_LEFT));
    }

    public function toString(): string
    {
        return $this->value;
    }
}
