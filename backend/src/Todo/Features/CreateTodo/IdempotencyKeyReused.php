<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

/** The Idempotency-Key already created a todo from a different request body. */
final class IdempotencyKeyReused extends ProblemException
{
    public function __construct()
    {
        parent::__construct('This Idempotency-Key was already used for a different request.');
    }

    public function type(): ProblemType
    {
        return ProblemType::IdempotencyKeyReused;
    }
}
