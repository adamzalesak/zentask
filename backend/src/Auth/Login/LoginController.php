<?php

declare(strict_types=1);

namespace App\Auth\Login;

use App\Auth\UserView;
use App\Shared\OpenApi\ProblemResponse;
use Nelmio\ApiDocBundle\Attribute\Model;
use Nelmio\ApiDocBundle\Attribute\Security;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\UnsupportedMediaTypeHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * JSON logins are handled by the firewall's `json_login` authenticator before this
 * controller runs; it is reached only by non-JSON requests, which get 415.
 */
#[Route('/api/auth/login', name: 'api_auth_login', methods: ['POST'])]
#[OA\Post(
    operationId: 'login',
    summary: 'Log in',
    requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: new Model(type: LoginInput::class))),
    tags: ['Auth'],
    responses: [
        new OA\Response(response: 200, description: 'Logged in (session cookie set)', content: new Model(type: UserView::class)),
        new ProblemResponse(400, 'Missing field or invalid JSON'),
        new ProblemResponse(401, 'Invalid credentials'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(415, 'Not a JSON request'),
        new ProblemResponse(429, 'Too many login attempts'),
    ],
)]
#[Security(name: 'csrf')]
final readonly class LoginController
{
    public function __invoke(): Response
    {
        throw new UnsupportedMediaTypeHttpException('Send the credentials as application/json.');
    }
}
