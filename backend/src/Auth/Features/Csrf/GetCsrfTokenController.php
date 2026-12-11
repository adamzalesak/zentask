<?php

declare(strict_types=1);

namespace App\Auth\Features\Csrf;

use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

/**
 * Hands out the session-bound CSRF token (ADR 0004). Starts the session.
 */
#[Route('/api/auth/csrf', name: 'api_auth_csrf', methods: ['GET'])]
#[OA\Get(
    operationId: 'getCsrfToken',
    summary: 'Get the CSRF token of the current session',
    tags: ['Auth'],
    responses: [new OA\Response(response: 200, description: 'The token to send as `X-CSRF-Token` on unsafe requests', content: new Model(type: CsrfTokenView::class))],
)]
final readonly class GetCsrfTokenController
{
    public const TOKEN_ID = 'api';

    public function __construct(private CsrfTokenManagerInterface $tokens)
    {
    }

    public function __invoke(): JsonResponse
    {
        return new JsonResponse(new CsrfTokenView($this->tokens->getToken(self::TOKEN_ID)->getValue()));
    }
}
