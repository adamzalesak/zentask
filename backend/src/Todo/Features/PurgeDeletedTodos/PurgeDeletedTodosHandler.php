<?php

declare(strict_types=1);

namespace App\Todo\Features\PurgeDeletedTodos;

use App\Todo\Domain\TodoRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/** Deletes for good what has been in the trash longer than the retention (ADR 0019). */
#[AsMessageHandler(bus: 'command.bus')]
final readonly class PurgeDeletedTodosHandler
{
    public function __construct(private TodoRepository $todos, private ClockInterface $clock)
    {
    }

    public function __invoke(PurgeDeletedTodosCommand $command): int
    {
        return $this->todos->purgeDeletedBefore(
            $this->clock->now()->modify(\sprintf('-%d days', $command->retentionDays)),
        );
    }
}
