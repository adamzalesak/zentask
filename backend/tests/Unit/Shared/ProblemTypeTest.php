<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared;

use App\Shared\Problem\ProblemType;
use PHPUnit\Framework\Attributes\TestWith;
use PHPUnit\Framework\TestCase;

/** The enum is the single table of ADR 0013: type, status and title. */
final class ProblemTypeTest extends TestCase
{
    #[TestWith([ProblemType::MalformedRequest, 400])]
    #[TestWith([ProblemType::Unauthenticated, 401])]
    #[TestWith([ProblemType::InvalidCredentials, 401])]
    #[TestWith([ProblemType::Forbidden, 403])]
    #[TestWith([ProblemType::CsrfTokenInvalid, 403])]
    #[TestWith([ProblemType::NotFound, 404])]
    #[TestWith([ProblemType::MethodNotAllowed, 405])]
    #[TestWith([ProblemType::UsernameTaken, 409])]
    #[TestWith([ProblemType::UnsupportedMediaType, 415])]
    #[TestWith([ProblemType::ValidationFailed, 422])]
    #[TestWith([ProblemType::IdempotencyKeyReused, 422])]
    #[TestWith([ProblemType::TooManyLoginAttempts, 429])]
    #[TestWith([ProblemType::TooManyRequests, 429])]
    #[TestWith([ProblemType::InternalError, 500])]
    public function test_status(ProblemType $type, int $status): void
    {
        self::assertSame($status, $type->status());
    }

    public function test_every_type_has_a_title(): void
    {
        foreach (ProblemType::cases() as $type) {
            self::assertNotSame('', $type->title(), $type->name);
        }
    }
}
