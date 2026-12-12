<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Todo\Domain\KeyFormat;
use App\Todo\Domain\Todo;
use App\Todo\Domain\TodoKey;
use App\Todo\Domain\TodoKeySequenceRepository;
use App\Todo\Domain\TodoRepository;
use App\Todo\TodoView;
use App\User\Domain\UserRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/**
 * Runs inside the command bus transaction (ADR 0005, 0007): lock the owner's sequence
 * row → take the next number → insert. A failure rolls the counter back with it.
 *
 * Idempotency (ADR 0018): the same lock serializes the owner's creates, so looking the key
 * up right after taking it is race-free — a concurrent retry waits, then finds the record.
 * The record is written in the same transaction as the todo: both exist, or neither.
 */
#[AsMessageHandler(bus: 'command.bus')]
final readonly class CreateTodoHandler
{
    public function __construct(
        private TodoKeySequenceRepository $sequences,
        private TodoRepository $todos,
        private UserRepository $users,
        private KeyFormat $keyFormat,
        private ClockInterface $clock,
        private CreateRequestRepository $requests,
    ) {
    }

    public function __invoke(CreateTodoCommand $command): CreatedTodo
    {
        $sequence = $this->sequences->getForUpdate($command->ownerId);

        $key = $command->idempotencyKey;
        if (null !== $key && null !== $earlier = $this->requests->find($command->ownerId, $key)) {
            return $earlier->matches($command->fingerprint())
                ? new CreatedTodo($earlier->response(), replayed: true)
                : throw new IdempotencyKeyReused();
        }

        $number = $sequence->take();

        $todo = Todo::create(
            $this->users->reference($command->ownerId),
            $number,
            TodoKey::create($this->keyFormat, $number),
            $command->title,
            $command->description,
            $this->clock->now(),
        );
        $this->todos->add($todo);
        $view = TodoView::fromTodo($todo);

        if (null !== $key) {
            $this->requests->add(new CreateRequest($todo->getOwner(), $key, $command->fingerprint(), $view, $this->clock->now()));
        }

        return new CreatedTodo($view, replayed: false);
    }
}
