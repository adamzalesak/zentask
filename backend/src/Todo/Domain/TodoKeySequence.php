<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

/**
 * Per-user counter of todo numbers (ADR 0005). Locked with SELECT … FOR UPDATE while a
 * todo is created; never decremented, so numbers are never reused.
 */
#[ORM\Entity]
#[ORM\Table(name: 'todo_key_sequence')]
class TodoKeySequence
{
    /** The owner, mapped as a scalar id (FK declared in the migration), not an association. */
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME)]
    private Uuid $ownerId;

    #[ORM\Column]
    private int $nextNumber;

    private function __construct()
    {
    }

    public static function start(Uuid $ownerId): self
    {
        $sequence = new self();
        $sequence->ownerId = $ownerId;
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
        return $this->ownerId;
    }
}
