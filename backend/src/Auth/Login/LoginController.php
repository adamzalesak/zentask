<?php

declare(strict_types=1);

namespace App\Auth\Login;

use App\Auth\UserView;
use App\Shared\OpenApi\ProblemView;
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
        new OA\Response(response: 400, description: 'Missing field or invalid JSON', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 401, description: 'Invalid credentials', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 403, description: 'Missing or invalid CSRF token', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 415, description: 'Not a JSON request', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 429, description: 'Too many login attempts', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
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
