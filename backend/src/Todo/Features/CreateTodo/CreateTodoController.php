<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemResponse;
use App\Todo\TodoInput;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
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
        new ProblemResponse(400, 'Malformed JSON body'),
        new ProblemResponse(415, 'Body is not JSON'),
        new ProblemResponse(401, 'Not logged in'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(422, 'Validation failed'),
    ],
)]
final readonly class CreateTodoController
{
    public function __construct(private CommandBus $commands, private UrlGeneratorInterface $urls)
    {
    }

    public function __invoke(#[CurrentUser] User $user, #[MapRequestPayload(acceptFormat: 'json')] TodoInput $input): JsonResponse
    {
        $todo = $this->commands->dispatch(new CreateTodoCommand($user->getId(), $input->title, $input->description));

        return new JsonResponse($todo, Response::HTTP_CREATED, ['Location' => $this->urls->generate('api_todos_get', ['key' => $todo->key])]);
    }
}
