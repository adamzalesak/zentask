<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261212135612 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Idempotent create: remember creates made under an Idempotency-Key (ADR 0018)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE todo_create_request (idempotency_key UUID NOT NULL, fingerprint VARCHAR(64) NOT NULL, response JSON NOT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, owner_id UUID NOT NULL, PRIMARY KEY (owner_id, idempotency_key))');
        $this->addSql('CREATE INDEX IDX_FF59D50F7E3C61F9 ON todo_create_request (owner_id)');
        $this->addSql('ALTER TABLE todo_create_request ADD CONSTRAINT FK_FF59D50F7E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE todo_create_request DROP CONSTRAINT FK_FF59D50F7E3C61F9');
        $this->addSql('DROP TABLE todo_create_request');
    }
}
