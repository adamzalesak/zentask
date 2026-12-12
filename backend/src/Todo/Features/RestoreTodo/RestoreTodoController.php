<?php

declare(strict_types=1);

namespace App\Todo\Features\RestoreTodo;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemResponse;
use App\Todo\Domain\TodoKey;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}/restore', name: 'api_todos_restore', requirements: ['key' => TodoKey::ROUTE_REQUIREMENT], methods: ['POST'])]
#[OA\Post(
    operationId: 'restoreTodo',
    parameters: [new OA\PathParameter(name: 'key', description: 'Todo key, e.g. ZEN00001', schema: new OA\Schema(type: 'string', pattern: TodoKey::PATTERN))],
    summary: 'Undo a delete: take the todo out of the trash, with its key and state (ADR 0019)',
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 200, description: 'The restored todo (also when it was not deleted)', content: new Model(type: TodoView::class)),
        new ProblemResponse(401, 'Not logged in'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(404, 'No such todo of this user (or already purged from the trash)'),
    ],
)]
final readonly class RestoreTodoController
{
    public function __construct(private CommandBus $commands)
    {
    }

    public function __invoke(string $key, #[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse($this->commands->dispatch(new RestoreTodoCommand($user->getId(), $key)));
    }
}
