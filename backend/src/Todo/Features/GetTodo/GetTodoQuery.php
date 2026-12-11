<?php

declare(strict_types=1);

namespace App\Todo\Features\GetTodo;

use App\Shared\Bus\Query;
use App\Todo\TodoView;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Query<TodoView>
 */
final readonly class GetTodoQuery implements Query
{
    public function __construct(
        public Uuid $ownerId,
        public string $key,
    ) {
    }
}
