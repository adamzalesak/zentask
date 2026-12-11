<?php

declare(strict_types=1);

namespace App\Auth\Logout;

use App\Shared\OpenApi\ProblemView;
use Nelmio\ApiDocBundle\Attribute\Model;
use Nelmio\ApiDocBundle\Attribute\Security;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Handled by the firewall's logout listener (session invalidated server-side); the
 * body never runs. POST only: a cross-site GET navigation cannot log the user out.
 */
#[Route('/api/auth/logout', name: 'api_auth_logout', methods: ['POST'])]
#[OA\Post(
    operationId: 'logout',
    summary: 'Log out (destroys the session)',
    tags: ['Auth'],
    responses: [
        new OA\Response(response: 204, description: 'Logged out (also when there was no session)'),
        new OA\Response(response: 403, description: 'Missing or invalid CSRF token', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
#[Security(name: 'csrf')]
final readonly class LogoutController
{
    public function __invoke(): Response
    {
        throw new \LogicException('Handled by the firewall logout listener.');
    }
}
