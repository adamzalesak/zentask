<?php

declare(strict_types=1);

namespace App\User\Features\Register;

use App\User\Domain\User;
use Symfony\Component\Validator\Constraints as Assert;

/** HTTP body of `POST /api/auth/register`. */
final readonly class RegisterInput
{
    public function __construct(
        #[Assert\NotBlank(normalizer: 'trim')]
        #[Assert\Length(max: User::NAME_MAX, normalizer: 'trim')]
        public string $firstName,
        #[Assert\NotBlank(normalizer: 'trim')]
        #[Assert\Length(max: User::NAME_MAX, normalizer: 'trim')]
        public string $lastName,
        #[Assert\NotBlank]
        #[Assert\Regex(
            // `D`: `$` must not match before a trailing newline ("anette\n").
            pattern: '/'.User::USERNAME_PATTERN.'/D',
            // Nelmio exports the HTML pattern, which by default drops the anchors; JSON Schema
            // patterns are unanchored, so export the anchored form.
            htmlPattern: User::USERNAME_PATTERN,
            message: 'Use 3–32 characters: letters, digits, dots, underscores or hyphens.',
        )]
        public string $username,
        #[Assert\NotBlank]
        #[Assert\Length(min: 8, max: 128)]
        public string $password,
    ) {
    }
}
