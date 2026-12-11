<?php

declare(strict_types=1);

namespace App\Shared\Problem;

/**
 * A domain or application error with a stable Problem Details type (ADR 0013).
 * The exception message, when not empty, is user-safe and becomes the `detail`.
 */
abstract class ProblemException extends \RuntimeException
{
    /** Stable slug: the problem type is `/problems/<slug>`. */
    abstract public function slug(): string;

    abstract public function status(): int;

    abstract public function title(): string;

    /**
     * @return list<array{field: string, message: string}>
     */
    public function violations(): array
    {
        return [];
    }
}
