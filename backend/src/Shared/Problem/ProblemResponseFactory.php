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
    public function create(string $slug, int $status, string $title, ?string $detail = null, array $violations = []): JsonResponse
    {
        $body = [
            'type' => '/problems/'.$slug,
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
}
