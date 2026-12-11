<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use App\User\Domain\User;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

/**
 * Per-user counter of todo numbers (ADR 0005). Locked with SELECT … FOR UPDATE while a
 * todo is created; never decremented, so numbers are never reused.
 */
#[ORM\Entity]
#[ORM\Table(name: 'todo_key_sequence')]
class TodoKeySequence
{
    /** The owner is the identity: one sequence per user, removed with the user. */
    #[ORM\Id]
    #[ORM\OneToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column]
    private int $nextNumber;

    private function __construct()
    {
    }

    public static function start(User $owner): self
    {
        $sequence = new self();
        $sequence->owner = $owner;
        $sequence->nextNumber = 1;

        return $sequence;
    }

    /** Returns the next number and advances the counter. */
    public function take(): int
    {
        return $this->nextNumber++;
    }

    public function getOwnerId(): Uuid
    {
        return $this->owner->getId();
    }
}
