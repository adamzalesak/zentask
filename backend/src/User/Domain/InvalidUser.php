<?php

declare(strict_types=1);

namespace App\User\Domain;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

/** A user invariant was violated; surfaces as 422 with a field violation (like InvalidTodo). */
final class InvalidUser extends ProblemException
{
    public function __construct(private readonly string $field, private readonly string $reason)
    {
        parent::__construct($reason);
    }

    public function type(): ProblemType
    {
        return ProblemType::ValidationFailed;
    }

    public function status(): int
    {
        return 422;
    }

    public function title(): string
    {
        return 'Validation failed';
    }

    public function violations(): array
    {
        return [['field' => $this->field, 'message' => $this->reason]];
    }
}
