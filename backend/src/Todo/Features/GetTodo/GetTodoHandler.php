<?php

declare(strict_types=1);

namespace App\Todo\Features\GetTodo;

use App\Todo\Domain\TodoRepository;
use App\Todo\TodoView;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler(bus: 'query.bus')]
final readonly class GetTodoHandler
{
    public function __construct(private TodoRepository $todos)
    {
    }

    public function __invoke(GetTodoQuery $query): TodoView
    {
        return TodoView::fromTodo($this->todos->getByOwnerAndKey($query->ownerId, $query->key));
    }
}
