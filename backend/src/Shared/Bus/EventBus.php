<?php

declare(strict_types=1);

namespace App\Shared\Bus;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Messenger\MessageBusInterface;

/**
 * Publishes domain events to the synchronous `event.bus`; handlers run inside the
 * current command's transaction (ADR 0016). Not final so tests can spy on it.
 */
class EventBus
{
    public function __construct(#[Autowire(service: 'event.bus')] private readonly MessageBusInterface $eventBus)
    {
    }

    public function publish(object ...$events): void
    {
        foreach ($events as $event) {
            $this->eventBus->dispatch($event);
        }
    }
}
