<?php

declare(strict_types=1);

namespace App\Shared\OpenApi;

use App\Shared\Problem\ProblemType;
use OpenApi\Attributes as OA;

/**
 * OpenAPI schema of the RFC 9457 problem document (ADR 0013). Documentation only:
 * responses are built by ProblemResponseFactory.
 */
#[OA\Schema(required: ['type', 'title', 'status'])]
final readonly class ProblemView
{
    /**
     * @param list<ViolationView>|null $violations
     */
    public function __construct(
        #[OA\Property(description: 'Stable problem type URI.', example: '/problems/validation-failed')]
        public ProblemType $type,
        #[OA\Property(example: 'Validation failed')]
        public string $title,
        #[OA\Property(example: 422)]
        public int $status,
        public ?string $detail = null,
        public ?array $violations = null,
    ) {
    }
}
