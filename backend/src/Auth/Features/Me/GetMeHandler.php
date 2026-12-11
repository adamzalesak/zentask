<?php

declare(strict_types=1);

namespace App\Auth\Features\Me;

use App\Auth\UserView;
use App\User\Domain\UserRepository;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler(bus: 'query.bus')]
final readonly class GetMeHandler
{
    public function __construct(private UserRepository $users)
    {
    }

    public function __invoke(GetMeQuery $query): UserView
    {
        return UserView::fromUser($this->users->get($query->userId));
    }
}
