"use strict";

const PowerShell = require("../lib");

(async () => {
    try {
        // Run a script file (relative paths are resolved against `cwd`)
        // and use its output in the rest of the code
        const { output } = await PowerShell.promise(`./create_account.ps1 -Id "42"`, {
            executionpolicy: "Bypass",
            cwd: __dirname,
            env: { MY_VARIABLE: "some value" }
        });
        console.log(output);
    } catch (err) {
        // The process could not be started or exited with a non-zero code
        console.error(err.errorOutput || err);
    }
})();
