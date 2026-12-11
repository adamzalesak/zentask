<?php

declare(strict_types=1);

namespace App\Tests\Unit\User;

use App\Shared\Problem\ProblemType;
use App\User\Domain\InvalidUser;
use App\User\Domain\User;
use App\User\Domain\UserRegistered;
use PHPUnit\Framework\Attributes\DataProvider;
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

    /**
     * @return iterable<string, array{string, string, string, string}>
     */
    public static function invalidRegistrations(): iterable
    {
        yield 'blank first name' => ['   ', 'Black', 'anette', 'firstName'];
        yield 'blank last name' => ['Anette', '', 'anette', 'lastName'];
        yield 'first name too long' => [str_repeat('a', User::NAME_MAX + 1), 'Black', 'anette', 'firstName'];
        yield 'username too short' => ['Anette', 'Black', 'ab', 'username'];
        yield 'username with a space' => ['Anette', 'Black', 'bad name', 'username'];
        yield 'username with a trailing newline' => ['Anette', 'Black', "anette\n!", 'username'];
    }

    #[DataProvider('invalidRegistrations')]
    public function test_register_enforces_its_invariants(string $firstName, string $lastName, string $username, string $field): void
    {
        try {
            User::register($firstName, $lastName, $username, 'hash', new \DateTimeImmutable());
            self::fail('Expected InvalidUser.');
        } catch (InvalidUser $e) {
            self::assertSame(ProblemType::ValidationFailed, $e->type());
            self::assertSame(422, $e->status());
            self::assertSame($field, $e->violations()[0]['field']);
        }
    }
}
