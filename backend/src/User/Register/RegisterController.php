<?php

declare(strict_types=1);

namespace App\User\Register;

use App\Auth\UserView;
use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemResponse;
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
        new ProblemResponse(400, 'Malformed JSON body'),
        new ProblemResponse(415, 'Body is not JSON'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(409, 'Username taken'),
        new ProblemResponse(422, 'Validation failed'),
    ],
)]
#[OASecurity(name: 'csrf')]
final readonly class RegisterController
{
    public function __construct(private CommandBus $commands, private Security $security)
    {
    }

    public function __invoke(#[MapRequestPayload(acceptFormat: 'json')] RegisterInput $input): JsonResponse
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
