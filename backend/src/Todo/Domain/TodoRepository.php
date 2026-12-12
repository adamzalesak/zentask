<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * Every lookup goes through the owner: another user's todo is never loaded (ADR 0007).
 * Todos in the trash (ADR 0019) are left out, except where a method says otherwise.
 *
 * @extends ServiceEntityRepository<Todo>
 */
class TodoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Todo::class);
    }

    /** Exact, case-sensitive key match. */
    public function getByOwnerAndKey(Uuid $ownerId, string $key): Todo
    {
        return $this->findOneBy(['owner' => $ownerId, 'key' => $key, 'deletedAt' => null]) ?? throw new TodoNotFound();
    }

    /** Like getByOwnerAndKey, but also finds a todo in the trash (for a restore). */
    public function getByOwnerAndKeyIncludingDeleted(Uuid $ownerId, string $key): Todo
    {
        return $this->findOneBy(['owner' => $ownerId, 'key' => $key]) ?? throw new TodoNotFound();
    }

    /**
     * @return list<Todo>
     */
    public function listByOwner(Uuid $ownerId): array
    {
        return $this->findBy(['owner' => $ownerId, 'deletedAt' => null], ['number' => 'ASC']);
    }

    public function add(Todo $todo): void
    {
        $this->getEntityManager()->persist($todo);
    }

    public function remove(Todo $todo): void
    {
        $this->getEntityManager()->remove($todo);
    }

    /** Empties the trash of todos deleted before $cutoff, for every user; returns how many. */
    public function purgeDeletedBefore(\DateTimeImmutable $cutoff): int
    {
        return $this->createQueryBuilder('t')
            ->delete()
            ->where('t.deletedAt < :cutoff')
            ->setParameter('cutoff', $cutoff, Types::DATETIMETZ_IMMUTABLE)
            ->getQuery()
            ->execute();
    }
}
