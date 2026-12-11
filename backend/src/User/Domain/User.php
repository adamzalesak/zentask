<?php

declare(strict_types=1);

namespace App\User\Domain;

use App\Shared\Domain\RecordsDomainEvents;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Uid\Uuid;

/**
 * An account. Identity only — todo concerns live in the Todo module (ADR 0005, 0016).
 */
#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\Table(name: 'app_user')]
#[ORM\UniqueConstraint(name: 'uniq_app_user_username', columns: ['username'])]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    use RecordsDomainEvents;

    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME)]
    private Uuid $id;

    #[ORM\Column(length: 32)]
    private string $username;

    #[ORM\Column(length: 50)]
    private string $firstName;

    #[ORM\Column(length: 50)]
    private string $lastName;

    #[ORM\Column(length: 255)]
    private string $passwordHash;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    private function __construct()
    {
    }

    public static function register(string $firstName, string $lastName, string $username, string $passwordHash, \DateTimeImmutable $now): self
    {
        $user = new self();
        $user->id = Uuid::v7();
        $user->firstName = trim($firstName);
        $user->lastName = trim($lastName);
        $user->username = self::normalizeUsername($username);
        $user->passwordHash = $passwordHash;
        $user->createdAt = $now;
        $user->recordThat(new UserRegistered($user->id));

        return $user;
    }

    /** Usernames are case-insensitive: stored and looked up lowercased. */
    public static function normalizeUsername(string $username): string
    {
        return mb_strtolower(trim($username));
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    public function getFirstName(): string
    {
        return $this->firstName;
    }

    public function getLastName(): string
    {
        return $this->lastName;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    /**
     * @return non-empty-string
     */
    public function getUserIdentifier(): string
    {
        \assert('' !== $this->username);

        return $this->username;
    }

    public function getPassword(): string
    {
        return $this->passwordHash;
    }

    /**
     * @return list<string>
     */
    public function getRoles(): array
    {
        return ['ROLE_USER'];
    }

    /** A cheaper algorithm or higher cost was configured: store the rehashed password. */
    public function upgradePasswordHash(string $passwordHash): void
    {
        $this->passwordHash = $passwordHash;
    }

    /**
     * The user is serialized into the session: store a crc32c of the hash instead of the
     * hash itself, so a leaked session table leaks no password hashes while a password
     * change still invalidates existing sessions (Symfony ≥ 7.3).
     *
     * @return array<mixed>
     */
    public function __serialize(): array
    {
        // Same keys PHP would use by default (mangled private property names).
        $data = (array) $this;
        $data["\0".self::class."\0passwordHash"] = hash('crc32c', $this->passwordHash);

        return $data;
    }

    #[\Deprecated]
    public function eraseCredentials(): void
    {
    }
}
