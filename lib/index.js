"use strict";

const isUndefined = require("is-undefined")
    , EventEmitter = require("events").EventEmitter
    , spawn = require("spawno")
    , isWin = require("is-win")
    ;

module.exports = class PowerShell extends EventEmitter {
    /**
     * PowerShell
     *
     * @name PowerShell
     * @function
     * @param {String} input The command or PowerShell script ro execute.
     * @param {Object} opt An object containing the following fields:
     *
     *  - `debug` (Boolean): Turn on/off the debug messages (default: `false`).
     *  - `noprofile` (Boolean): Turn on/off noprofile parameter (default: `true`).
     *  - `executionpolicy` (Enum): Run powershell with specified executionpolicy (default: System default). Valid enum values are `Restricted`, `AllSigned`, `RemoteSigned`, `Unrestricted`, `Bypass`, `Undefined`.
     *  - `PSCore` (Boolean) : Turn on/off 'pwsh' the executable for PowerShell Core as opposed to Windowes PowerShell (default: 'false').
     *  - `path` (String): A custom path to the PowerShell executable (e.g. a portable `pwsh` build). When set, it is used instead of `powershell`/`pwsh`.
     *  - `env` (Object): Environment variables to set in the PowerShell process. They are merged into the current `process.env`.
     *  - `cwd` (String): The working directory of the PowerShell process (default: `process.cwd()`).
     *
     * To run a script file, pass its path (and arguments) as input, e.g. `new PowerShell("./script.ps1 -Name 'Alice'")`.
     * Relative paths are resolved against the working directory. If the path contains spaces, quote it and use the call operator: `& './my script.ps1'`.
     *
     * @param {Function} cb The callback function (optional), called with `(err, stdout, stderr, code)`.
     */
    constructor (input, opt, cb){
        super();

        opt = opt || {};
        opt.debug = isUndefined(opt.debug) ? false : opt.debug;
        opt.noprofile = isUndefined(opt.noprofile) ? true : opt.noprofile;
        opt.PSCore = isUndefined(opt.PSCore) ? false : opt.PSCore;
        const EXE_NAME = opt.path || `${opt.PSCore?'pwsh':'powershell'}${isWin() ? ".exe" : ""}`;
        let args = [];

        if (opt.noprofile) {
            args.push("-NoProfile");
        }

        if (!isUndefined(opt.executionpolicy)) {
            args.push("-ExecutionPolicy", opt.executionpolicy);
        }

        args.push("-Command", "& {" + input + "}");

        let spawnOpts = { stdio: ["ignore", "pipe", "pipe" ] };

        if (!isUndefined(opt.env)) {
            spawnOpts.env = Object.assign({}, process.env, opt.env);
        }

        if (!isUndefined(opt.cwd)) {
            spawnOpts.cwd = opt.cwd;
        }

        let _proc = this.proc = spawn(
            EXE_NAME
          , args
          , spawnOpts
          , cb
        );

        _proc.stdout.setEncoding("utf8");
        _proc.stderr.setEncoding("utf8");
        _proc.on("error", err => this.emit("error", err));

        if (opt.debug){
            console.log(`<${EXE_NAME}> Starting ${_proc.pid} on ${process.platform}`);
        }

        let chunks = [];

        _proc.stdout.on("data", chunk => {
            if (typeof chunk === "string") {
                chunks.push(chunk);
            } else {
                chunks.push.apply(chunks, chunk);
            }
        });

        _proc.stderr.on("data", err => this.emit("error-output", err));
        _proc.on("close", code => {
            if (opt.debug) {
                console.log(`<${EXE_NAME}> Process ${_proc.pid} exited with code ${code}`);
            }
            this.emit("output", chunks.join(""))
            this.emit("end", code);
        });
    }

    /**
     * kill
     * Terminates the running PowerShell process.
     *
     * @name kill
     * @function
     * @param {String} signal The signal to send (default: `"SIGTERM"`).
     * @returns {Boolean} `true` if the signal was sent, `false` otherwise.
     */
    kill (signal) {
        return this.proc.kill(signal);
    }

    /**
     * PowerShell.promise
     * Runs the command and returns a promise, so the output can be used with `await`.
     *
     * @name promise
     * @function
     * @param {String} input The command or PowerShell script to execute.
     * @param {Object} opt The same options the `PowerShell` constructor accepts.
     * @returns {Promise} A promise resolving with an object containing `output` (stdout),
     * `errorOutput` (stderr) and `code` (the exit code). It rejects if the process
     * cannot be started or exits with a non-zero code; the error has the same
     * `output`, `errorOutput` and `code` fields.
     */
    static promise (input, opt) {
        return new Promise((resolve, reject) => {
            let ps = new PowerShell(input, opt)
              , output = ""
              , errorOutput = ""
              ;

            ps.on("error", reject);
            ps.on("output", data => output = data);
            ps.on("error-output", data => errorOutput += data);
            ps.on("end", code => {
                let res = { output, errorOutput, code };
                if (code === 0) {
                    return resolve(res);
                }
                let err = new Error(errorOutput || `PowerShell exited with code ${code}`);
                Object.assign(err, res);
                reject(err);
            });
        });
    }
};
