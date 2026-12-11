<?php

declare(strict_types=1);

namespace App\Tests\Unit\User;

use App\Shared\Bus\EventBus;
use App\User\Domain\User;
use App\User\Domain\UsernameTaken;
use App\User\Domain\UserRegistered;
use App\User\Domain\UserRepository;
use App\User\Features\Register\RegisterCommand;
use App\User\Features\Register\RegisterHandler;
use Doctrine\DBAL\Driver\Exception as DriverException;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\Messenger\Envelope;
use Symfony\Component\Messenger\MessageBusInterface;
use Symfony\Component\PasswordHasher\Hasher\PasswordHasherFactory;

final class RegisterHandlerTest extends TestCase
{
    public function test_unique_violation_on_flush_becomes_username_taken(): void
    {
        $users = self::createStub(UserRepository::class);
        $users->method('findByUsername')->willReturn(null);
        $users->method('flush')->willThrowException(new UniqueConstraintViolationException(self::driverException(), null));
        $events = new EventBusSpy();

        $this->expectException(UsernameTaken::class);

        try {
            $this->handler($users, $events)(new RegisterCommand('Anette', 'Black', 'anette', 'password123'));
        } finally {
            self::assertSame([], $events->published);
        }
    }

    public function test_handler_publishes_released_events(): void
    {
        $users = self::createStub(UserRepository::class);
        $users->method('findByUsername')->willReturn(null);
        $flushed = false;
        $users->method('flush')->willReturnCallback(static function () use (&$flushed): void {
            $flushed = true;
        });
        $events = new EventBusSpy(static function () use (&$flushed): void {
            self::assertTrue($flushed, 'events are published after the flush');
        });

        $user = $this->handler($users, $events)(new RegisterCommand('Anette', 'Black', 'Anette', 'password123'));

        self::assertEquals([new UserRegistered($user->getId())], $events->published);
        self::assertSame([], $user->releaseEvents());
    }

    public function test_existing_username_is_rejected_before_insert(): void
    {
        $users = self::createMock(UserRepository::class);
        $users->method('findByUsername')->willReturn(User::register('A', 'B', 'anette', 'x', new \DateTimeImmutable()));
        $users->expects(self::never())->method('add');

        $this->expectException(UsernameTaken::class);

        $this->handler($users, new EventBusSpy())(new RegisterCommand('Anette', 'Black', 'ANETTE', 'password123'));
    }

    private function handler(UserRepository $users, EventBus $events): RegisterHandler
    {
        return new RegisterHandler(
            $users,
            new PasswordHasherFactory([User::class => ['algorithm' => 'plaintext']]),
            $events,
            new MockClock('2026-12-11 10:00:00'),
        );
    }

    private static function driverException(): DriverException
    {
        return new class('duplicate key') extends \Exception implements DriverException {
            public function getSQLState(): string
            {
                return '23505';
            }
        };
    }
}

final class EventBusSpy extends EventBus
{
    /** @var list<object> */
    public array $published = [];

    /** @var (\Closure(): void)|null */
    private ?\Closure $onPublish;

    public function __construct(?\Closure $onPublish = null)
    {
        parent::__construct(new class implements MessageBusInterface {
            public function dispatch(object $message, array $stamps = []): Envelope
            {
                throw new \LogicException('not used');
            }
        });
        $this->onPublish = $onPublish;
    }

    public function publish(object ...$events): void
    {
        if (null !== $this->onPublish) {
            ($this->onPublish)();
        }
        foreach ($events as $event) {
            $this->published[] = $event;
        }
    }
}
