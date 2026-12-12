<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Todo\TodoView;
use App\User\Domain\User;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

/**
 * A create that succeeded under an Idempotency-Key (ADR 0018): a retry with the same key
 * gets this response back instead of a second todo. Slice-private, not part of the domain.
 */
#[ORM\Entity]
#[ORM\Table(name: 'todo_create_request')]
class CreateRequest
{
    #[ORM\Id]
    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'owner_id', nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    private Uuid $idempotencyKey;

    /** Which request the key was used for: a retry must send the same body. */
    #[ORM\Column(length: 64)]
    private string $fingerprint;

    /**
     * @var array{key: string, title: string, description: ?string, completed: bool, completedAt: ?string, createdAt: string, updatedAt: string}
     *                                                                                                                                           the TodoView sent back the first time
     */
    #[ORM\Column(type: Types::JSON)]
    private array $response;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    public function __construct(User $owner, Uuid $idempotencyKey, string $fingerprint, TodoView $response, \DateTimeImmutable $createdAt)
    {
        $this->owner = $owner;
        $this->idempotencyKey = $idempotencyKey;
        $this->fingerprint = $fingerprint;
        $this->response = [
            'key' => $response->key,
            'title' => $response->title,
            'description' => $response->description,
            'completed' => $response->completed,
            'completedAt' => $response->completedAt,
            'createdAt' => $response->createdAt,
            'updatedAt' => $response->updatedAt,
        ];
        $this->createdAt = $createdAt;
    }

    public function matches(string $fingerprint): bool
    {
        return hash_equals($this->fingerprint, $fingerprint);
    }

    public function response(): TodoView
    {
        $r = $this->response;

        return new TodoView($r['key'], $r['title'], $r['description'], $r['completed'], $r['completedAt'], $r['createdAt'], $r['updatedAt']);
    }
}
