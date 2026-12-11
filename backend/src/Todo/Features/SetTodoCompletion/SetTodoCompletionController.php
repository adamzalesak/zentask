<?php

declare(strict_types=1);

namespace App\Todo\Features\SetTodoCompletion;

use App\Shared\Bus\CommandBus;
use App\Shared\OpenApi\ProblemResponse;
use App\Todo\Domain\TodoKey;
use App\Todo\TodoView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos/{key}/completion', name: 'api_todos_completion', requirements: ['key' => TodoKey::ROUTE_REQUIREMENT], methods: ['PUT'])]
#[OA\Put(
    operationId: 'setTodoCompletion',
    parameters: [new OA\PathParameter(name: 'key', description: 'Todo key, e.g. ZEN00001', schema: new OA\Schema(type: 'string', pattern: TodoKey::PATTERN))],
    summary: 'Mark a todo completed or open again (idempotent)',
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 200, description: 'The updated todo', content: new Model(type: TodoView::class)),
        new ProblemResponse(400, 'Malformed JSON body'),
        new ProblemResponse(415, 'Body is not JSON'),
        new ProblemResponse(401, 'Not logged in'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(404, 'No such todo of this user'),
        new ProblemResponse(422, 'Validation failed'),
    ],
)]
final readonly class SetTodoCompletionController
{
    public function __construct(private CommandBus $commands)
    {
    }

    public function __invoke(string $key, #[CurrentUser] User $user, #[MapRequestPayload(acceptFormat: 'json')] CompletionInput $input): JsonResponse
    {
        return new JsonResponse($this->commands->dispatch(new SetTodoCompletionCommand($user->getId(), $key, $input->completed)));
    }
}
