<?php

declare(strict_types=1);

namespace App\Todo\Features\RestoreTodo;

use App\Todo\Domain\TodoRepository;
use App\Todo\TodoView;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/** Takes the todo out of the trash (ADR 0019); restoring one that is not deleted is a no-op. */
#[AsMessageHandler(bus: 'command.bus')]
final readonly class RestoreTodoHandler
{
    public function __construct(private TodoRepository $todos)
    {
    }

    public function __invoke(RestoreTodoCommand $command): TodoView
    {
        $todo = $this->todos->getByOwnerAndKeyIncludingDeleted($command->ownerId, $command->key);
        $todo->restore();

        return TodoView::fromTodo($todo);
    }
}
