"use strict";

const { spawnSync } = require('node:child_process');
const { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { stripVTControlCharacters } = require('node:util');
const test = require('tape');

test('CLI output and exit codes', (t) => {
    const directory = mkdtempSync(join(tmpdir(), 'check-engine-'));
    const cli = join(__dirname, '../bin/check-engine.js');
    const manifest = join(directory, 'package.json');
    const runWithColorEnv = (forceColor, ...args) => spawnSync(process.execPath, [cli, ...args], {
        cwd: directory,
        encoding: 'utf8',
        env: { ...process.env, FORCE_COLOR: forceColor }
    });
    const run = (...args) => runWithColorEnv('0', ...args);

    try {
        writeFileSync(manifest, '{"engines":{"node":">=22.13.0"}}');
        const good = run();
        t.equal(good.status, 0);
        t.match(good.stdout, /node was validated with >=22\.13\.0\./);
        t.match(good.stdout, /Environment looks good!/);
        t.equal(good.stdout, stripVTControlCharacters(good.stdout), 'plain output contains no ANSI escapes');

        const colored = run('--color', manifest);
        t.equal(colored.status, 0);
        t.notEqual(colored.stdout, stripVTControlCharacters(colored.stdout), '--color styles redirected stdout');
        t.equal(stripVTControlCharacters(colored.stdout), good.stdout);

        const uncolored = runWithColorEnv('1', '--no-color', manifest);
        t.equal(uncolored.status, 0);
        t.equal(uncolored.stdout, good.stdout, '--no-color disables ANSI even with FORCE_COLOR');

        writeFileSync(manifest, '{"engines":{}}');
        const empty = run();
        t.equal(empty.status, 0);
        t.match(empty.stdout, /Environment looks good!/);

        writeFileSync(manifest, '{"engines":{"node":"<1","unknownTool":">=1"}}');
        const mismatch = run(manifest);
        t.equal(mismatch.status, 1);
        t.match(mismatch.stdout, /node version is incorrect! Expected <1 but was v\d/);
        t.match(mismatch.stdout, /unknownTool was expected, but no validator found!/);
        t.match(mismatch.stdout, /Environment is invalid!/);
        t.equal(mismatch.stdout, stripVTControlCharacters(mismatch.stdout));
        t.equal(run(manifest, '--ignore').status, 0);

        writeFileSync(manifest, '{');
        const invalid = run('--ignore');
        t.equal(invalid.status, 255);
        t.match(invalid.stdout, /not found in the current directory/);

        const help = run('--help');
        t.equal(help.status, 0);
        t.match(help.stdout, /Synopsis/);

        const version = run('--version');
        t.equal(version.status, 0);
        t.equal(version.stdout.trim(), require('../package.json').version);
    }
    finally {
        rmSync(directory, { recursive: true, force: true });
    }
    t.end();
});

test('CLI version with hoisted dependencies', (t) => {
    const directory = mkdtempSync(join(tmpdir(), 'check-engine-consumer-'));
    const root = join(__dirname, '..');
    const dependencies = join(directory, 'node_modules');
    const installed = join(dependencies, 'check-engine');

    try {
        mkdirSync(installed, { recursive: true });
        writeFileSync(join(directory, 'package.json'), '{"name":"consumer","version":"9.8.7"}');
        for (const entry of ['bin', 'lib', 'package.json']) {
            cpSync(join(root, entry), join(installed, entry), { recursive: true });
        }
        for (const entry of readdirSync(join(root, 'node_modules')).filter((name) => !name.startsWith('.'))) {
            symlinkSync(join(root, 'node_modules', entry), join(dependencies, entry), 'junction');
        }

        for (const flag of ['--version', '-v']) {
            const result = spawnSync(process.execPath, [
                '--preserve-symlinks', join(installed, 'bin/check-engine.js'), flag
            ], { cwd: directory, encoding: 'utf8' });
            t.equal(result.status, 0);
            t.equal(result.stdout.trim(), require('../package.json').version, flag);
        }
    }
    finally {
        rmSync(directory, { recursive: true, force: true });
    }
    t.end();
});
