"use strict";

const path = require('path');
const { exec } = require('child_process');
const fs = require('fs');
const jsonfile = require('jsonfile');
const validatorRules = require('./validatorRules');

async function check(pathToPackage) {

    let engines;

    const checkerResult = {
        status: 0,
        message: {},
        packages: []
    };

    const packageJsonPath = pathToPackage || path.join(process.cwd(), 'package.json');
    try {
        fs.accessSync(packageJsonPath);
        engines = jsonfile.readFileSync(packageJsonPath).engines;
    }
    catch {
        checkerResult.message = {
            text: `✘ '${packageJsonPath}' not found in the current directory so I can't validate what you need!`,
            type: 'error'
        };
        checkerResult.status = -1;

        return checkerResult;
    }

    if (!engines) {
        checkerResult.message = {
            text: '✘ No engines found in package.json so I can\'t validate what you need!',
            type: 'error'
        };
        checkerResult.status = -1;

        return checkerResult;
    }

    const thingsToCheck = Object.getOwnPropertyNames(engines);
    const results = await Promise.allSettled(thingsToCheck.map(validate));
    const environmentIsValid = results.every((result) => result.status === 'fulfilled' && result.value);
    checkerResult.message = environmentIsValid
        ? { text: 'Environment looks good!', type: 'success' }
        : { text: 'Environment is invalid!', type: 'error' };
    return checkerResult;

    function validate(name) {

        // find it in the validators
        const validator = validatorRules[name];

        if (validator === undefined) {
            checkerResult.packages.push({
                name: name,
                validatorFound: false,
                type: 'warn'
            });
            return Promise.resolve(false);
        }

        // call the validator and pass in the version we expect
        return execAndCheck(validator, engines[name]).then((results) => {
            if (results.result) {
                checkerResult.packages.push({
                    name: name,
                    validatorFound: true,
                    expectedVersion: engines[name],
                    foundVersion: engines[name],
                    type: 'success'
                });
            }
            else {
                checkerResult.packages.push({
                    name: name,
                    validatorFound: true,
                    expectedVersion: engines[name],
                    foundVersion: results.reason.trim() || 'missing',
                    type: 'error'
                });
            }

            return Promise.resolve(results.result);
        }).catch((error) => {
            checkerResult.packages.push({
                name: name,
                validatorFound: true,
                expectedVersion: engines[name],
                commandError: error,
                type: 'error'
            });
            return Promise.reject();
        });
    }

    function execAndCheck(validator, expectedVersion) {
        return new Promise((resolve, reject) => {
            exec(validator.versionCheck, (error, stdout) => {
                if (error) {
                    reject(error instanceof Error ? error : new Error(String(error)));
                }
                else {
                    resolve(stdout);
                }
            });
        }).then((result) => {
            return {
                result: validator.versionValidate(result, expectedVersion),
                reason: result
            };
        });
    }
}
module.exports = check;
