#!/usr/bin/env node

'use strict';

const { styleText } = require('node:util');
const checker = require('../lib/checkSystem.js');
const yargs = require('yargs/yargs');
const commandLineUsage = require('command-line-usage');
const pkg = require('../package.json');

const commandLineOptions = [
    {
        header: 'check-engine',
        content: 'A utility to check your package.json engines in Node.js projects.'
    },
    {
        header: 'Synopsis',
        content: [
            '$ check-engine',
            '$ check-engine <argument> <options>',
            '$ check-engine --help'
        ]
    },
    {
        header: 'Arguments',
        content: [
            { name: 'file', summary: `Optional path to the {italic package.json} file to process. Defaults to 
                                        {italic package.json} file in running directory if not provided.` }
        ]
    },
    {
        header: 'Options',
        optionList: [
            {
                name: 'help',
                description: 'Display this usage guide.',
                alias: 'h',
                type: Boolean
            },
            {
                name: 'ignore',
                description: 'Do not end the process with an exit code if there are errors validating packages.',
                type: Boolean
            },
            {
                name: 'version',
                description: 'Display version information.',
                alias: 'v',
                type: Boolean
            }
        ]
    }
];

const usage = commandLineUsage(commandLineOptions);
const argv = yargs(process.argv.slice(2))
    .help(false)
    .version(pkg.version)
    .alias('v', 'version')
    .argv;

if (argv.help || argv.h) {
    console.log(usage);
    process.exit(0);
}

const ignoreValidationErrors = argv.ignore;
const fileToParse = argv._[0];

const styles = {
    success: 'green',
    info: 'grey',
    warn: 'yellow',
    error: 'red',
    summarySuccess: ['bold', 'underline', 'green'],
    summaryError: ['bold', 'underline', 'red']
};

function styleSummary(styles, text) {
    return styles.reduceRight((summary, style) => styleText(style, summary), text);
}

console.log(styleText(styles.info, 'Checking versions...'), '\n');

checker(fileToParse).then((result) => {
    // check if the process should exit prematurely
    if (result.status !== 0) {
        console.log(styleText(styles[result.message.type], result.message.text));
        process.exit(result.status);
    }

    // print out results for each package
    result.packages.forEach((p) => {
        const name = styleText('bold', p.name);
        if (p.type === 'success') {
            console.log(styleText(styles.success, `✔ ${name} was validated with ${p.expectedVersion}.`));
        }
        else if (p.type === 'warn') {
            console.log(styleText(styles.warn, `${name} was expected, but no validator found!`));
        }
        else if (p.type === 'error' && p.commandError) {
            console.log(styleText(styles.error, `✘ Error validating ${name}: ${p.commandError}`));
        }
        else if (p.type === 'error' && !p.commandError) {
            const detail = `✘ ${name} version is incorrect! Expected ${p.expectedVersion} but was ${p.foundVersion}.`;
            console.log(styleText(styles.error, detail));
        }
    });

    // print out a summary message
    if (result.message.type !== 'success') {
        console.log('\n', styleSummary(styles.summaryError, result.message.text));

        ignoreValidationErrors === true ? process.exit(0) : process.exit(1);
    }

    console.log('\n', styleSummary(styles.summarySuccess, result.message.text));
});
