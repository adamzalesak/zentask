<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Todo\TodoView;

final readonly class CreatedTodo
{
    public function __construct(
        public TodoView $todo,
        /** True when this answers a retry: the todo was created by an earlier request. */
        public bool $replayed,
    ) {
    }
}
