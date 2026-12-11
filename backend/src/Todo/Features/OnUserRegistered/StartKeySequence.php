<?php

declare(strict_types=1);

namespace App\Todo\Features\OnUserRegistered;

use App\Todo\Domain\TodoKeySequence;
use App\Todo\Domain\TodoKeySequenceRepository;
use App\User\Domain\UserRegistered;
use App\User\Domain\UserRepository;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/**
 * Reaction of the Todo module to a new user: start their key sequence, in the same
 * transaction as the registration (ADR 0005, ADR 0016).
 */
#[AsMessageHandler(bus: 'event.bus')]
final readonly class StartKeySequence
{
    public function __construct(
        private TodoKeySequenceRepository $sequences,
        private UserRepository $users,
    ) {
    }

    public function __invoke(UserRegistered $event): void
    {
        $this->sequences->add(TodoKeySequence::start($this->users->reference($event->userId)));
    }
}
