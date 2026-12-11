<?php

declare(strict_types=1);

namespace App\Tests\Api\Foundation;

use App\Tests\Api\ApiTestCase;
use App\User\Domain\User;
use PHPUnit\Framework\Attributes\TestWith;

/**
 * The frontend generates its form validation from openapi.json (ADR 0017), so the
 * constraints exported there must be complete and mean the same as on the server.
 */
final class OpenApiContractTest extends ApiTestCase
{
    public function test_every_exported_pattern_is_anchored(): void
    {
        $patterns = [];
        foreach ($this->schemas() as $schemaName => $schema) {
            foreach ($this->properties($schema) as $propertyName => $property) {
                if (\is_array($property) && isset($property['pattern']) && \is_string($property['pattern'])) {
                    $patterns["$schemaName.$propertyName"] = $property['pattern'];
                }
            }
        }

        foreach ($this->operations() as $where => $operation) {
            foreach (\is_array($operation['parameters'] ?? null) ? $operation['parameters'] : [] as $parameter) {
                if (\is_array($parameter) && \is_array($parameter['schema'] ?? null) && \is_string($parameter['schema']['pattern'] ?? null)) {
                    $patterns["$where {$this->parameterName($parameter)}"] = $parameter['schema']['pattern'];
                }
            }
        }

        self::assertNotEmpty($patterns);
        foreach ($patterns as $where => $pattern) {
            // JSON Schema patterns are not implicitly anchored: without ^…$ they match substrings.
            // (A rough check — `^a|b$` would pass; good enough for the patterns we write.)
            self::assertStringStartsWith('^', $pattern, $where);
            self::assertStringEndsWith('$', $pattern, $where);
        }
    }

    public function test_constraints_are_exported(): void
    {
        $schemas = $this->schemas();

        self::assertSame(200, $this->property($schemas, 'TodoInput', 'title')['maxLength'] ?? null);
        self::assertSame(5000, $this->property($schemas, 'TodoInput', 'description')['maxLength'] ?? null);
        self::assertSame(8, $this->property($schemas, 'RegisterInput', 'password')['minLength'] ?? null);
        self::assertSame(128, $this->property($schemas, 'RegisterInput', 'password')['maxLength'] ?? null);
        self::assertSame(50, $this->property($schemas, 'RegisterInput', 'firstName')['maxLength'] ?? null);
        self::assertSame(50, $this->property($schemas, 'RegisterInput', 'lastName')['maxLength'] ?? null);
        // The exported pattern is the very rule the server applies.
        self::assertSame(
            User::USERNAME_PATTERN,
            $this->property($schemas, 'RegisterInput', 'username')['pattern'] ?? null,
        );
    }

    public function test_problem_responses_are_documented_as_problem_json(): void
    {
        $checked = 0;
        foreach ($this->operations() as $where => $operation) {
            foreach (self::stringKeyed(\is_array($operation['responses'] ?? null) ? $operation['responses'] : []) as $status => $response) {
                if ((int) $status < 400 || !\is_array($response)) {
                    continue;
                }
                $content = \is_array($response['content'] ?? null) ? $response['content'] : [];
                self::assertSame(['application/problem+json'], array_keys($content), "$where $status");
                ++$checked;
            }
        }
        self::assertGreaterThan(20, $checked);
    }

    #[TestWith(['POST /api/auth/register'])]
    #[TestWith(['POST /api/todos'])]
    #[TestWith(['PUT /api/todos/{key}'])]
    #[TestWith(['PUT /api/todos/{key}/completion'])]
    public function test_endpoints_with_a_json_body_document_400_and_415(string $operation): void
    {
        $responses = $this->operations()[$operation]['responses'] ?? null;

        self::assertIsArray($responses);
        self::assertArrayHasKey('400', $responses);
        self::assertArrayHasKey('415', $responses);
    }

    public function test_problem_types_are_an_enum_in_the_contract(): void
    {
        $type = $this->property($this->schemas(), 'Problem', 'type');
        $enum = $type['enum'] ?? null;
        if (null === $enum && isset($type['$ref']) && \is_string($type['$ref'])) {
            $enum = $this->property(['ProblemType' => ['properties' => ['x' => $this->schemas()[basename($type['$ref'])] ?? null]]], 'ProblemType', 'x')['enum'] ?? null;
        }

        self::assertIsArray($enum);
        self::assertContains('/problems/forbidden', $enum);
        self::assertContains('/problems/csrf-token-invalid', $enum);
    }

    /** @param array<mixed> $parameter */
    private function parameterName(array $parameter): string
    {
        return \is_string($parameter['name'] ?? null) ? $parameter['name'] : '?';
    }

    /** @return array<string, array<mixed>> "METHOD /path" => operation */
    private function operations(): array
    {
        $doc = $this->json('GET', '/api/doc.json')['body'];
        $paths = \is_array($doc['paths'] ?? null) ? $doc['paths'] : [];
        $operations = [];
        foreach (self::stringKeyed($paths) as $path => $methods) {
            foreach (self::stringKeyed(\is_array($methods) ? $methods : []) as $method => $operation) {
                if (\is_array($operation)) {
                    $operations[strtoupper($method).' '.$path] = $operation;
                }
            }
        }

        return $operations;
    }

    /** @return array<string, mixed> */
    private function schemas(): array
    {
        $result = $this->json('GET', '/api/doc.json');
        self::assertResponseStatusCodeSame(200);
        $components = $result['body']['components'] ?? null;
        self::assertIsArray($components);
        $schemas = $components['schemas'] ?? null;
        self::assertIsArray($schemas);

        return self::stringKeyed($schemas);
    }

    /** @return array<string, mixed> */
    private function properties(mixed $schema): array
    {
        if (!\is_array($schema) || !isset($schema['properties']) || !\is_array($schema['properties'])) {
            return [];
        }

        return self::stringKeyed($schema['properties']);
    }

    /**
     * @param array<string, mixed> $schemas
     *
     * @return array<string, mixed>
     */
    private function property(array $schemas, string $schema, string $property): array
    {
        $value = $this->properties($schemas[$schema] ?? null)[$property] ?? null;
        self::assertIsArray($value, "$schema.$property");

        return self::stringKeyed($value);
    }

    /**
     * @param array<mixed> $array
     *
     * @return array<string, mixed>
     */
    private static function stringKeyed(array $array): array
    {
        $result = [];
        foreach ($array as $key => $value) {
            $result[(string) $key] = $value;
        }

        return $result;
    }
}
