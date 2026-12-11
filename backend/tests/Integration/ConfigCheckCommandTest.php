<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;

final class ConfigCheckCommandTest extends KernelTestCase
{
    public function test_valid_configuration_passes(): void
    {
        $tester = new CommandTester((new Application(self::bootKernel()))->find('app:config:check'));

        self::assertSame(Command::SUCCESS, $tester->execute([]));
        self::assertStringContainsString('ZEN', $tester->getDisplay());
    }
}
