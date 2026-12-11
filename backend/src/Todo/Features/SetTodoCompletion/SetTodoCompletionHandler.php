<?php

declare(strict_types=1);

namespace App\Todo\Features\SetTodoCompletion;

use App\Todo\Domain\TodoRepository;
use App\Todo\TodoView;
use Psr\Clock\ClockInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler(bus: 'command.bus')]
final readonly class SetTodoCompletionHandler
{
    public function __construct(private TodoRepository $todos, private ClockInterface $clock)
    {
    }

    public function __invoke(SetTodoCompletionCommand $command): TodoView
    {
        $todo = $this->todos->getByOwnerAndKey($command->ownerId, $command->key);
        if ($command->completed) {
            $todo->complete($this->clock->now());
        } else {
            $todo->reopen($this->clock->now());
        }

        return TodoView::fromTodo($todo);
    }
}
