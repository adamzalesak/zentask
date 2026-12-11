<?php

declare(strict_types=1);

namespace App\Shared\Bus;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Messenger\HandleTrait;
use Symfony\Component\Messenger\MessageBusInterface;

/**
 * Typed wrapper over `command.bus` (middleware `doctrine_transaction`, ADR 0007).
 */
final class CommandBus
{
    use HandleTrait;

    public function __construct(#[Autowire(service: 'command.bus')] MessageBusInterface $commandBus)
    {
        $this->messageBus = $commandBus;
    }

    /**
     * @template T
     *
     * @param Command<T> $command
     *
     * @return T
     */
    public function dispatch(Command $command): mixed
    {
        /* @var T */
        return $this->handle($command);
    }
}
