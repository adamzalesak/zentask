<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * Every lookup goes through the owner: another user's todo is never loaded (ADR 0007).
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
        return $this->findOneBy(['owner' => $ownerId, 'key' => $key]) ?? throw new TodoNotFound();
    }

    /**
     * @return list<Todo>
     */
    public function listByOwner(Uuid $ownerId): array
    {
        /* @var list<Todo> */
        return $this->findBy(['owner' => $ownerId], ['number' => 'ASC']);
    }

    public function add(Todo $todo): void
    {
        $this->getEntityManager()->persist($todo);
    }

    public function remove(Todo $todo): void
    {
        $this->getEntityManager()->remove($todo);
    }
}
