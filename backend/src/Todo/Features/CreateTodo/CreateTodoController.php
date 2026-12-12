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
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Uid\Uuid;

#[Route('/api/todos', name: 'api_todos_create', methods: ['POST'])]
#[OA\Post(
    operationId: 'createTodo',
    summary: 'Create a todo; it gets the next key of the user\'s sequence',
    // Both schemes at once: a session cookie AND the CSRF header.
    security: [['session' => [], 'csrf' => []]],
    tags: ['Todos'],
    parameters: [
        new OA\HeaderParameter(
            name: 'Idempotency-Key',
            description: 'A UUID per create attempt; a retry with the same key and body returns the first response instead of creating again (ADR 0018).',
            required: false,
            schema: new OA\Schema(type: 'string', format: 'uuid'),
        ),
    ],
    responses: [
        new OA\Response(
            response: 201,
            description: 'Created (or, for a retried Idempotency-Key, created earlier)',
            headers: [
                new OA\Header(header: 'Location', description: '/api/todos/{key}', schema: new OA\Schema(type: 'string')),
                new OA\Header(header: 'Idempotent-Replayed', description: 'true when this answers a retry', schema: new OA\Schema(type: 'string', enum: ['true', 'false'])),
            ],
            content: new Model(type: TodoView::class),
        ),
        new ProblemResponse(400, 'Malformed JSON body, or an Idempotency-Key that is not a UUID'),
        new ProblemResponse(415, 'Body is not JSON'),
        new ProblemResponse(401, 'Not logged in'),
        new ProblemResponse(403, 'Missing or invalid CSRF token'),
        new ProblemResponse(422, 'Validation failed, or the Idempotency-Key was used with a different body'),
    ],
)]
final readonly class CreateTodoController
{
    public function __construct(private CommandBus $commands, private UrlGeneratorInterface $urls)
    {
    }

    public function __invoke(#[CurrentUser] User $user, #[MapRequestPayload(acceptFormat: 'json')] TodoInput $input, Request $request): JsonResponse
    {
        $created = $this->commands->dispatch(new CreateTodoCommand(
            $user->getId(),
            $input->title,
            $input->description,
            self::idempotencyKey($request),
        ));

        return new JsonResponse($created->todo, Response::HTTP_CREATED, [
            'Location' => $this->urls->generate('api_todos_get', ['key' => $created->todo->key]),
            'Idempotent-Replayed' => $created->replayed ? 'true' : 'false',
        ]);
    }

    private static function idempotencyKey(Request $request): ?Uuid
    {
        $key = $request->headers->get('Idempotency-Key');
        if (null === $key) {
            return null;
        }
        if (!Uuid::isValid($key)) {
            throw new BadRequestHttpException('Idempotency-Key must be a UUID.');
        }

        return Uuid::fromString($key);
    }
}
