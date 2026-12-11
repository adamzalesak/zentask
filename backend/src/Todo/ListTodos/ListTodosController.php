<?php

declare(strict_types=1);

namespace App\Todo\ListTodos;

use App\Shared\Bus\QueryBus;
use App\Shared\OpenApi\ProblemView;
use App\Todo\TodoListView;
use App\User\Domain\User;
use Nelmio\ApiDocBundle\Attribute\Model;
use Nelmio\ApiDocBundle\Attribute\Security;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/todos', name: 'api_todos_list', methods: ['GET'])]
#[OA\Get(
    operationId: 'listTodos',
    summary: 'All todos of the logged-in user, ordered by number',
    tags: ['Todos'],
    responses: [
        new OA\Response(response: 200, description: 'The user\'s todos', content: new Model(type: TodoListView::class)),
        new OA\Response(response: 401, description: 'Not logged in', content: new OA\JsonContent(ref: new Model(type: ProblemView::class))),
    ],
)]
#[Security(name: 'session')]
final readonly class ListTodosController
{
    public function __construct(private QueryBus $queries)
    {
    }

    public function __invoke(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse($this->queries->ask(new ListTodosQuery($user->getId())));
    }
}
