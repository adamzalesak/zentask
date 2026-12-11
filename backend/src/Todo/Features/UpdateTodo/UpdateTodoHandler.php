<?php

declare(strict_types=1);

namespace App\Todo\Features\UpdateTodo;

use App\Todo\Domain\TodoRepository;
use App\Todo\TodoView;
use Psr\Clock\ClockInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/** Replaces title and description; completion changes only via /completion. */
#[AsMessageHandler(bus: 'command.bus')]
final readonly class UpdateTodoHandler
{
    public function __construct(private TodoRepository $todos, private ClockInterface $clock)
    {
    }

    public function __invoke(UpdateTodoCommand $command): TodoView
    {
        $todo = $this->todos->getByOwnerAndKey($command->ownerId, $command->key);
        $now = $this->clock->now();
        $todo->rename($command->title, $now);
        $todo->describe($command->description, $now);

        return TodoView::fromTodo($todo);
    }
}
