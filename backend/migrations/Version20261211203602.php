<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261211203602 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Todos and per-user todo key sequences (backfilled for existing users)';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE todo (id UUID NOT NULL, number INT NOT NULL, "key" VARCHAR(32) NOT NULL, title VARCHAR(200) NOT NULL, description TEXT DEFAULT NULL, completed_at TIMESTAMP(0) WITH TIME ZONE DEFAULT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, updated_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, owner_id UUID NOT NULL, PRIMARY KEY (id))');
        $this->addSql('CREATE UNIQUE INDEX uniq_todo_owner_number ON todo (owner_id, number)');
        $this->addSql('CREATE UNIQUE INDEX uniq_todo_owner_key ON todo (owner_id, key)');
        $this->addSql('CREATE INDEX IDX_5A0EB6A07E3C61F9 ON todo (owner_id)');
        $this->addSql('CREATE TABLE todo_key_sequence (owner_id UUID NOT NULL, next_number INT NOT NULL, PRIMARY KEY (owner_id))');
        $this->addSql('ALTER TABLE todo ADD CONSTRAINT FK_5A0EB6A07E3C61F9 FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE');
        // The sequence maps its owner as a scalar id (ADR 0005); the FK lives only here.
        $this->addSql('ALTER TABLE todo_key_sequence ADD CONSTRAINT fk_todo_key_sequence_owner FOREIGN KEY (owner_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE');
        // Users registered before this feature get their sequence here.
        $this->addSql('INSERT INTO todo_key_sequence (owner_id, next_number) SELECT id, 1 FROM app_user ON CONFLICT DO NOTHING');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE todo DROP CONSTRAINT FK_5A0EB6A07E3C61F9');
        $this->addSql('DROP TABLE todo');
        $this->addSql('DROP TABLE todo_key_sequence');
    }
}
