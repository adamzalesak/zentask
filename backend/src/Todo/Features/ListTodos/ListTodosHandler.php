<?php

declare(strict_types=1);

namespace App\Todo\Features\ListTodos;

use App\Todo\Domain\TodoRepository;
use App\Todo\TodoListView;
use App\Todo\TodoView;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler(bus: 'query.bus')]
final readonly class ListTodosHandler
{
    public function __construct(private TodoRepository $todos)
    {
    }

    public function __invoke(ListTodosQuery $query): TodoListView
    {
        return new TodoListView(array_map(TodoView::fromTodo(...), $this->todos->listByOwner($query->ownerId)));
    }
}
