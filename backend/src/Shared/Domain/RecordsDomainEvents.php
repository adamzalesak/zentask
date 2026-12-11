<?php

declare(strict_types=1);

namespace App\Shared\Domain;

/**
 * Aggregates record what happened; the command handler publishes the released events
 * to the synchronous event bus (ADR 0016).
 */
trait RecordsDomainEvents
{
    /** @var list<object> */
    private array $domainEvents = [];

    protected function recordThat(object $event): void
    {
        $this->domainEvents[] = $event;
    }

    /**
     * @return list<object>
     */
    public function releaseEvents(): array
    {
        $events = $this->domainEvents;
        $this->domainEvents = [];

        return $events;
    }
}
