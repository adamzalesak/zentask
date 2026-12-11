<?php

declare(strict_types=1);

namespace App\Todo;

use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;

final readonly class TodoListView
{
    /**
     * @param list<TodoView> $items ordered by number (creation order)
     */
    public function __construct(
        #[OA\Property(type: 'array', items: new OA\Items(ref: new Model(type: TodoView::class)))]
        public array $items,
    ) {
    }
}
