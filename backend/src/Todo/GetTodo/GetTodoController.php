<?php

declare(strict_types=1);

namespace App\Todo\GetTodo;

use App\Shared\Bus\QueryBus;
use App\Shared\OpenApi\ProblemView;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}', name: 'api_todos_get', methods: ['GET'])]
#[OA\Get(
    operationId: 'getTodo',
    summary: 'One todo of the logged-in user, by key (exact, case-sensitive)',
    security: [['session' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 200, description: 'The todo', content: new Model(type: TodoView::class)),
        new OA\Response(response: 401, description: 'Not logged in', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 404, description: 'No such todo of this user', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
final readonly class GetTodoController
{
    public function __construct(private QueryBus $queries)
    {
    }

    public function __invoke(string $key, #[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse($this->queries->ask(new GetTodoQuery($user->getId(), $key)));
    }
}
