<?php

declare(strict_types=1);

namespace App\Tests\Api\Foundation;

use App\Tests\Api\ApiTestCase;
use App\User\Register\RegisterInput;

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
            RegisterInput::USERNAME_PATTERN,
            $this->property($schemas, 'RegisterInput', 'username')['pattern'] ?? null,
        );
    }

    /** @return array<string, mixed> */
    private function schemas(): array
    {
        $result = $this->json('GET', '/api/doc.json');
        self::assertSame(200, $result['status']);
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
