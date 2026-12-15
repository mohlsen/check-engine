"use strict";

const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { stripVTControlCharacters } = require('node:util');
const test = require('tape');

test('CLI output and exit codes', (t) => {
    const directory = mkdtempSync(join(tmpdir(), 'check-engine-'));
    const cli = join(__dirname, '../bin/check-engine.js');
    const manifest = join(directory, 'package.json');
    const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
        cwd: directory,
        encoding: 'utf8',
        env: { ...process.env, FORCE_COLOR: '0' }
    });

    try {
        writeFileSync(manifest, '{"engines":{"node":">=22.13.0"}}');
        const good = run();
        t.equal(good.status, 0);
        t.match(good.stdout, /node was validated with >=22\.13\.0\./);
        t.match(good.stdout, /Environment looks good!/);
        t.equal(good.stdout, stripVTControlCharacters(good.stdout), 'plain output contains no ANSI escapes');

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
