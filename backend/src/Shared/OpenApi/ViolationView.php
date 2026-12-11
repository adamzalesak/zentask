<?php

declare(strict_types=1);

namespace App\Shared\OpenApi;

use OpenApi\Attributes as OA;

#[OA\Schema(required: ['field', 'message'])]
final readonly class ViolationView
{
    public function __construct(
        #[OA\Property(example: 'title')]
        public string $field,
        #[OA\Property(example: 'This value should not be blank.')]
        public string $message,
    ) {
    }
}
