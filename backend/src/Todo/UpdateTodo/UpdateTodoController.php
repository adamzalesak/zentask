<?php

declare(strict_types=1);

namespace App\Todo\UpdateTodo;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemView;
use App\Todo\TodoInput;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}', name: 'api_todos_update', methods: ['PUT'])]
#[OA\Put(
    operationId: 'updateTodo',
    summary: 'Replace title and description (completion is unchanged)',
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 200, description: 'The updated todo', content: new Model(type: TodoView::class)),
        new OA\Response(response: 401, description: 'Not logged in', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 403, description: 'Missing or invalid CSRF token', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 404, description: 'No such todo of this user', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 422, description: 'Validation failed', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
final readonly class UpdateTodoController
{
    public function __construct(private CommandBus $commands)
    {
    }

    public function __invoke(string $key, #[CurrentUser] User $user, #[MapRequestPayload] TodoInput $input): JsonResponse
    {
        return new JsonResponse($this->commands->dispatch(
            new UpdateTodoCommand($user->getId(), $key, $input->title, $input->description),
        ));
    }
}
