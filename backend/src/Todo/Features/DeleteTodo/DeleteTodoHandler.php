<?php

declare(strict_types=1);

namespace App\Todo\Features\DeleteTodo;

use App\Todo\Domain\TodoRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/**
 * Moves the todo to the trash (ADR 0019), restorable with its key until purged. The key
 * sequence is untouched, so the key is never reused (ADR 0005).
 */
#[AsMessageHandler(bus: 'command.bus')]
final readonly class DeleteTodoHandler
{
    public function __construct(private TodoRepository $todos, private ClockInterface $clock)
    {
    }

    public function __invoke(DeleteTodoCommand $command): null
    {
        $this->todos->getByOwnerAndKey($command->ownerId, $command->key)->delete($this->clock->now());

        return null;
    }
}
