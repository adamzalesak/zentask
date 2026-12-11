<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Uid\Uuid;

final readonly class TodoKeySequenceRepository
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    /**
     * Loads the owner's sequence with SELECT … FOR UPDATE: concurrent creates for the
     * same user serialize here until the transaction commits (ADR 0005). Must run
     * inside a transaction (the command bus provides it).
     */
    public function getForUpdate(Uuid $ownerId): TodoKeySequence
    {
        return $this->em->find(TodoKeySequence::class, ['owner' => $ownerId], LockMode::PESSIMISTIC_WRITE)
            ?? throw new \LogicException(\sprintf('User %s has no todo key sequence.', $ownerId->toRfc4122()));
    }

    public function add(TodoKeySequence $sequence): void
    {
        $this->em->persist($sequence);
    }
}
