<?php

declare(strict_types=1);

namespace App\Todo\Features\SetTodoCompletion;

final readonly class CompletionInput
{
    public function __construct(
        public bool $completed,
    ) {
    }
}
