<?php

declare(strict_types=1);

namespace App\Todo\CreateTodo;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemView;
use App\Todo\TodoInput;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos', name: 'api_todos_create', methods: ['POST'])]
#[OA\Post(
    operationId: 'createTodo',
    summary: 'Create a todo; it gets the next key of the user\'s sequence',
    // Both schemes at once: a session cookie AND the CSRF header.
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(
            response: 201,
            description: 'Created',
            headers: [new OA\Header(header: 'Location', description: '/api/todos/{key}', schema: new OA\Schema(type: 'string'))],
            content: new Model(type: TodoView::class),
        ),
        new OA\Response(response: 401, description: 'Not logged in', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 403, description: 'Missing or invalid CSRF token', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
        new OA\Response(response: 422, description: 'Validation failed', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
final readonly class CreateTodoController
{
    public function __construct(private CommandBus $commands)
    {
    }

    public function __invoke(#[CurrentUser] User $user, #[MapRequestPayload] TodoInput $input): JsonResponse
    {
        $todo = $this->commands->dispatch(new CreateTodoCommand($user->getId(), $input->title, $input->description));

        return new JsonResponse($todo, Response::HTTP_CREATED, ['Location' => '/api/todos/'.$todo->key]);
    }
}
