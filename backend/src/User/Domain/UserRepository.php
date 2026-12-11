<?php

declare(strict_types=1);

namespace App\User\Domain;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Bridge\Doctrine\Security\User\UserLoaderInterface;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\Exception\UserNotFoundException;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\PasswordUpgraderInterface;
use Symfony\Component\Uid\Uuid;

/**
 * @extends ServiceEntityRepository<User>
 */
class UserRepository extends ServiceEntityRepository implements UserLoaderInterface, PasswordUpgraderInterface
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, User::class);
    }

    public function get(Uuid $id): User
    {
        return $this->find($id) ?? throw new \RuntimeException(\sprintf('User %s does not exist.', $id->toRfc4122()));
    }

    /** The user as a lazy reference: enough to point a relation at, without a SELECT. */
    public function reference(Uuid $id): User
    {
        return $this->getEntityManager()->getReference(User::class, $id)
            ?? throw new \RuntimeException(\sprintf('User %s does not exist.', $id->toRfc4122()));
    }

    public function findByUsername(string $username): ?User
    {
        return $this->findOneBy(['username' => User::normalizeUsername($username)]);
    }

    public function add(User $user): void
    {
        $this->getEntityManager()->persist($user);
    }

    public function flush(): void
    {
        $this->getEntityManager()->flush();
    }

    public function loadUserByIdentifier(string $identifier): User
    {
        // Only a well-formed username can name a user: PostgreSQL would cut "anette\0zz" at
        // the NUL and find "anette", while login throttling counts it as another username.
        if (1 !== preg_match('/'.User::USERNAME_PATTERN.'/D', $identifier)) {
            throw new UserNotFoundException();
        }

        return $this->findByUsername($identifier) ?? throw new UserNotFoundException();
    }

    /** Called by Security on login when the hasher settings changed (auto hasher). */
    public function upgradePassword(PasswordAuthenticatedUserInterface $user, string $newHashedPassword): void
    {
        if (!$user instanceof User) {
            throw new UnsupportedUserException(\sprintf('Unsupported user "%s".', $user::class));
        }
        $user->upgradePasswordHash($newHashedPassword);
        $this->getEntityManager()->flush();
    }
}
