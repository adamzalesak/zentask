<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

/** A todo invariant was violated; surfaces as 422 with a field violation. */
final class InvalidTodo extends ProblemException
{
    private function __construct(private readonly string $field, private readonly string $reason)
    {
        parent::__construct($reason);
    }

    public static function forTitle(string $reason): self
    {
        return new self('title', $reason);
    }

    public static function forDescription(string $reason): self
    {
        return new self('description', $reason);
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
