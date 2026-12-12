<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261212142453 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Soft delete: todos go to the trash and can be restored (ADR 0019)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE todo ADD deleted_at TIMESTAMP(0) WITH TIME ZONE DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE todo DROP deleted_at');
    }
}
