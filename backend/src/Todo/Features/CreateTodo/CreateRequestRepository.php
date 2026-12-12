<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Uid\Uuid;

final readonly class CreateRequestRepository
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function find(Uuid $ownerId, Uuid $idempotencyKey): ?CreateRequest
    {
        return $this->em->find(CreateRequest::class, ['owner' => $ownerId, 'idempotencyKey' => $idempotencyKey]);
    }

    public function add(CreateRequest $request): void
    {
        $this->em->persist($request);
    }
}
