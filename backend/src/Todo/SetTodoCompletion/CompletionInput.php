<?php

declare(strict_types=1);

namespace App\Todo\SetTodoCompletion;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CompletionInput
{
    public function __construct(
        #[Assert\NotNull]
        public bool $completed,
    ) {
    }
}
