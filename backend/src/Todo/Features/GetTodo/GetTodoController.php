<?php

declare(strict_types=1);

namespace App\Todo\Features\GetTodo;

use App\Shared\Bus\QueryBus;
use App\Shared\OpenApi\ProblemResponse;
use App\Todo\Domain\TodoKey;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}', name: 'api_todos_get', requirements: ['key' => TodoKey::ROUTE_REQUIREMENT], methods: ['GET'])]
#[OA\Get(
    operationId: 'getTodo',
    parameters: [new OA\PathParameter(name: 'key', description: 'Todo key, e.g. ZEN00001', schema: new OA\Schema(type: 'string', pattern: TodoKey::PATTERN))],
    summary: 'One todo of the logged-in user, by key (exact, case-sensitive)',
    security: [['session' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 200, description: 'The todo', content: new Model(type: TodoView::class)),
        new ProblemResponse(401, 'Not logged in'),
        new ProblemResponse(404, 'No such todo of this user'),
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
