<?php

declare(strict_types=1);

namespace App\Todo\Features\DeleteTodo;

use App\Todo\Domain\TodoRepository;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/** Hard delete; the key sequence is untouched, so the key is never reused (ADR 0005). */
#[AsMessageHandler(bus: 'command.bus')]
final readonly class DeleteTodoHandler
{
    public function __construct(private TodoRepository $todos)
    {
    }

    public function __invoke(DeleteTodoCommand $command): null
    {
        $this->todos->remove($this->todos->getByOwnerAndKey($command->ownerId, $command->key));

        return null;
    }
}
