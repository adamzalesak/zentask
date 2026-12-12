<?php

declare(strict_types=1);

namespace App\Todo\Features\DeleteTodo;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemResponse;
use App\Todo\Domain\TodoKey;
use App\User\Domain\User;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}', name: 'api_todos_delete', requirements: ['key' => TodoKey::ROUTE_REQUIREMENT], methods: ['DELETE'])]
#[OA\Delete(
    operationId: 'deleteTodo',
    parameters: [new OA\PathParameter(name: 'key', description: 'Todo key, e.g. ZEN00001', schema: new OA\Schema(type: 'string', pattern: TodoKey::PATTERN))],
    summary: 'Delete a todo: it goes to the trash, restorable until purged (ADR 0019); its key is never reused',
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 204, description: 'Deleted'),
        new ProblemResponse(401, 'Not logged in'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(404, 'No such todo of this user'),
    ],
)]
final readonly class DeleteTodoController
{
    public function __construct(private CommandBus $commands)
    {
    }

    public function __invoke(string $key, #[CurrentUser] User $user): Response
    {
        $this->commands->dispatch(new DeleteTodoCommand($user->getId(), $key));

        return new Response(null, Response::HTTP_NO_CONTENT);
    }
}
