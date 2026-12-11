<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use App\Shared\Problem\ProblemException;

/** Missing or someone else's todo — indistinguishable on purpose (ADR 0007). */
final class TodoNotFound extends ProblemException
{
    public function slug(): string
    {
        return 'not-found';
    }

    public function status(): int
    {
        return 404;
    }

    public function title(): string
    {
        return 'Task not found';
    }
}
