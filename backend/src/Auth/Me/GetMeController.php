<?php

declare(strict_types=1);

namespace App\Auth\Me;

use App\Auth\UserView;
use App\Shared\Bus\QueryBus;
use App\Shared\OpenApi\ProblemView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use Nelmio\ApiDocBundle\Attribute\Security;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/auth/me', name: 'api_auth_me', methods: ['GET'])]
#[OA\Get(
    operationId: 'getMe',
    summary: 'The logged-in user',
    tags: ['Auth'],
    responses: [
        new OA\Response(response: 200, description: 'The current user', content: new Model(type: UserView::class)),
        new OA\Response(response: 401, description: 'Not logged in', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
#[Security(name: 'session')]
final readonly class GetMeController
{
    public function __construct(private QueryBus $queries)
    {
    }

    public function __invoke(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse($this->queries->ask(new GetMeQuery($user->getId())));
    }
}
