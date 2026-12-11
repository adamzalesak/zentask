<?php

declare(strict_types=1);

namespace App\Todo\Features\ListTodos;

use App\Shared\Bus\Query;
use App\Todo\TodoListView;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Query<TodoListView>
 */
final readonly class ListTodosQuery implements Query
{
    public function __construct(public Uuid $ownerId)
    {
    }
}
