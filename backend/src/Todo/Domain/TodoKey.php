<?php

declare(strict_types=1);

namespace App\Todo\Domain;

/**
 * A Jira-like key: prefix + number zero-padded to the configured digits. Longer
 * numbers are never truncated (ZEN100000) — uniqueness beats cosmetics (ADR 0005).
 */
final readonly class TodoKey
{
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
