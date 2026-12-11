<?php

declare(strict_types=1);

namespace App\Tests\Unit\User;

use App\User\Domain\User;
use App\User\Domain\UserRegistered;
use PHPUnit\Framework\TestCase;

final class UserTest extends TestCase
{
    public function test_register_lowercases_username_and_trims_names(): void
    {
        $user = User::register('  Anette ', ' Black ', 'Anette', 'hash', new \DateTimeImmutable());

        self::assertSame('Anette', $user->getFirstName());
        self::assertSame('Black', $user->getLastName());
        self::assertSame('anette', $user->getUsername());
        self::assertSame('anette', $user->getUserIdentifier());
    }

    public function test_register_records_user_registered(): void
    {
        $user = User::register('Anette', 'Black', 'anette', 'hash', new \DateTimeImmutable());

        self::assertEquals([new UserRegistered($user->getId())], $user->releaseEvents());
    }

    public function test_the_session_never_stores_the_password_hash(): void
    {
        $hash = '$2y$13$abcdefghijklmnopqrstuuJ0123456789abcdefghijklmnopqrstu';
        $user = User::register('Anette', 'Black', 'anette', $hash, new \DateTimeImmutable());

        $serialized = serialize($user);

        self::assertStringNotContainsString($hash, $serialized);
        // A crc32c of the hash stays, so changing the password still invalidates sessions.
        self::assertStringContainsString(hash('crc32c', $hash), $serialized);
    }

    public function test_upgrade_password_hash_replaces_the_hash(): void
    {
        $user = User::register('Anette', 'Black', 'anette', 'old', new \DateTimeImmutable());

        $user->upgradePasswordHash('new');

        self::assertSame('new', $user->getPassword());
    }
}
