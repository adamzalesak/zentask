<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\Process\Process;

final class ConfigCheckCommandTest extends KernelTestCase
{
    public function test_valid_configuration_passes(): void
    {
        $tester = new CommandTester((new Application(self::bootKernel()))->find('app:config:check'));

        self::assertSame(Command::SUCCESS, $tester->execute([]));
        self::assertStringContainsString('ZEN', $tester->getDisplay());
    }

    public function test_invalid_configuration_stops_with_a_clear_message(): void
    {
        // Real environment variables win over .env files, so this is what a bad deploy sees.
        $process = new Process(['php', 'bin/console', 'app:config:check', '--env=test'], \dirname(__DIR__, 2), ['TODO_KEY_PREFIX' => 'zen']);
        $process->run();

        self::assertSame(1, $process->getExitCode());
        self::assertStringContainsString('TODO_KEY_PREFIX must be 1–10 uppercase letters', $process->getErrorOutput().$process->getOutput());
    }
}
