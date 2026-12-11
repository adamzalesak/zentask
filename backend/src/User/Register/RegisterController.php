<?php

declare(strict_types=1);

namespace App\User\Register;

use App\Auth\UserView;
use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemView;
use Nelmio\ApiDocBundle\Attribute\Model;
use Nelmio\ApiDocBundle\Attribute\Security as OASecurity;
use OpenApi\Attributes as OA;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/auth/register', name: 'api_auth_register', methods: ['POST'])]
#[OA\Post(
    operationId: 'register',
    summary: 'Create an account and log in',
    tags: ['Auth'],
    responses: [
        new OA\Response(response: 201, description: 'Registered and logged in (session cookie set)', content: new Model(type: UserView::class)),
        new OA\Response(response: 403, description: 'Missing or invalid CSRF token', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 409, description: 'Username taken', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 422, description: 'Validation failed', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
#[OASecurity(name: 'csrf')]
final readonly class RegisterController
{
    public function __construct(private CommandBus $commands, private Security $security)
    {
    }

    public function __invoke(#[MapRequestPayload] RegisterInput $input): JsonResponse
    {
        $user = $this->commands->dispatch(new RegisterCommand(
            $input->firstName,
            $input->lastName,
            $input->username,
            $input->password,
        ));

        // Programmatic login (ADR 0003): migrates the session and clears the CSRF token.
        $this->security->login($user, 'json_login', 'main');

        return new JsonResponse(UserView::fromUser($user), Response::HTTP_CREATED);
    }
}
