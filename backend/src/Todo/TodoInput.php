<?php

declare(strict_types=1);

namespace App\Todo;

use App\Todo\Domain\Todo;
use OpenApi\Attributes as OA;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Request body of create and update. The limits mirror the Todo invariants so they are
 * documented in OpenAPI; the aggregate enforces them again (ADR 0007).
 */
final readonly class TodoInput
{
    public function __construct(
        #[Assert\NotBlank(normalizer: 'trim')]
        #[Assert\Length(max: Todo::TITLE_MAX, normalizer: 'trim')]
        #[OA\Property(description: 'Trimmed; 1–'.Todo::TITLE_MAX.' characters.', example: 'Meeting with the contributors')]
        public string $title,
        #[Assert\Length(max: Todo::DESCRIPTION_MAX, normalizer: 'trim')]
        #[OA\Property(description: 'Trimmed; up to '.Todo::DESCRIPTION_MAX.' characters. Empty or whitespace-only clears it.', example: 'Prepare the agenda.')]
        public ?string $description = null,
    ) {
    }
}
