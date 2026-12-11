<?php

declare(strict_types=1);

namespace App\Shared\OpenApi;

use App\Shared\Problem\ProblemResponseFactory;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;

/**
 * An error response in the OpenAPI document: an RFC 9457 problem document served as
 * `application/problem+json`, exactly what ProblemResponseFactory sends (ADR 0013).
 */
final class ProblemResponse extends OA\Response
{
    public function __construct(int $status, string $description)
    {
        parent::__construct(
            response: $status,
            description: $description,
            content: new OA\MediaType(
                mediaType: ProblemResponseFactory::CONTENT_TYPE,
                schema: new OA\Schema(ref: new Model(type: ProblemView::class)),
            ),
        );
    }
}
