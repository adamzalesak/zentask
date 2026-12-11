<?php

declare(strict_types=1);

namespace App\User\Features\Register;

use App\Shared\Bus\EventBus;
use App\User\Domain\User;
use App\User\Domain\UsernameTaken;
use App\User\Domain\UserRepository;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Psr\Clock\ClockInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;
use Symfony\Component\PasswordHasher\Hasher\PasswordHasherFactoryInterface;

#[AsMessageHandler(bus: 'command.bus')]
final readonly class RegisterHandler
{
    public function __construct(
        private UserRepository $users,
        private PasswordHasherFactoryInterface $hashers,
        private EventBus $events,
        private ClockInterface $clock,
    ) {
    }

    public function __invoke(RegisterCommand $command): User
    {
        // Friendly check first; the unique index catches a concurrent duplicate below.
        if (null !== $this->users->findByUsername($command->username)) {
            throw new UsernameTaken();
        }

        $user = User::register(
            $command->firstName,
            $command->lastName,
            $command->username,
            $this->hashers->getPasswordHasher(User::class)->hash($command->plainPassword),
            $this->clock->now(),
        );
        $this->users->add($user);

        // Flush before publishing: a duplicate username surfaces here as UsernameTaken
        // (409, also when two registrations race), and the reactions (ADR 0016) then run
        // against a user that is already persisted.
        try {
            $this->users->flush();
        } catch (UniqueConstraintViolationException $e) {
            throw new UsernameTaken(previous: $e);
        }

        $this->events->publish(...$user->releaseEvents());

        return $user;
    }
}
