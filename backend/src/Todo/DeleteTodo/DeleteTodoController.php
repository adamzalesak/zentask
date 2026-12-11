<?php

declare(strict_types=1);

namespace App\Todo\DeleteTodo;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}', name: 'api_todos_delete', methods: ['DELETE'])]
#[OA\Delete(
    operationId: 'deleteTodo',
    summary: 'Delete a todo (its key is never reused)',
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 204, description: 'Deleted'),
        new OA\Response(response: 401, description: 'Not logged in', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 403, description: 'Missing or invalid CSRF token', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 404, description: 'No such todo of this user', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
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
