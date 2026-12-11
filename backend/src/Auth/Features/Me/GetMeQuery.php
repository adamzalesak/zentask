<?php

declare(strict_types=1);

namespace App\Auth\Features\Me;

use App\Auth\UserView;
use App\Shared\Bus\Query;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Query<UserView>
 */
final readonly class GetMeQuery implements Query
{
    public function __construct(public Uuid $userId)
    {
    }
}
