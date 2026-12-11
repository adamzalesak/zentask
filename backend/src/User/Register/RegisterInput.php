<?php

declare(strict_types=1);

namespace App\User\Register;

use Symfony\Component\Validator\Constraints as Assert;

/** HTTP body of `POST /api/auth/register`. */
final readonly class RegisterInput
{
    public function __construct(
        #[Assert\NotBlank(normalizer: 'trim')]
        #[Assert\Length(max: 50, normalizer: 'trim')]
        public string $firstName,
        #[Assert\NotBlank(normalizer: 'trim')]
        #[Assert\Length(max: 50, normalizer: 'trim')]
        public string $lastName,
        #[Assert\NotBlank]
        #[Assert\Regex(
            pattern: '/^[A-Za-z0-9._-]{3,32}$/',
            // Nelmio exports the HTML pattern, which by default drops the anchors; JSON Schema
            // patterns are unanchored, so keep them (ADR 0017).
            htmlPattern: '^[A-Za-z0-9._-]{3,32}$',
            message: 'Use 3–32 characters: letters, digits, dots, underscores or hyphens.',
        )]
        public string $username,
        #[Assert\NotBlank]
        #[Assert\Length(min: 8, max: 128)]
        public string $password,
    ) {
    }
}
