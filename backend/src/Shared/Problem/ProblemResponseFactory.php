<?php

declare(strict_types=1);

namespace App\Shared\Problem;

use Symfony\Component\HttpFoundation\JsonResponse;

/**
 * Builds RFC 9457 `application/problem+json` responses (ADR 0013).
 */
final class ProblemResponseFactory
{
    public const CONTENT_TYPE = 'application/problem+json';

    /**
     * @param list<array{field: string, message: string}> $violations
     */
    public function create(ProblemType $type, int $status, string $title, ?string $detail = null, array $violations = []): JsonResponse
    {
        $body = [
            'type' => $type->value,
            'title' => $title,
            'status' => $status,
        ];
        if (null !== $detail && '' !== $detail) {
            $body['detail'] = $detail;
        }
        if ([] !== $violations) {
            $body['violations'] = $violations;
        }

        return new JsonResponse($body, $status, ['Content-Type' => self::CONTENT_TYPE]);
    }

    /** The problem of a type, with the type's status and title. */
    public function forType(ProblemType $type): JsonResponse
    {
        return $this->create($type, $type->status(), $type->title());
    }

    /** The problem an exception stands for; its (user-safe) message becomes the detail. */
    public function fromException(ProblemException $problem): JsonResponse
    {
        return $this->create(
            $problem->type(),
            $problem->status(),
            $problem->title(),
            $problem->getMessage(),
            $problem->violations(),
        );
    }
}
