## Documentation

You can see below the API reference of this module.

### `PowerShell(input, opt, cb)` <sup><small><kbd>function</kbd></small></sup>

#### Params
- **String** `input`: The command or PowerShell script ro execute.
- **Object** `opt`: An object containing the following fields:

 - `debug` (Boolean): Turn on/off the debug messages (default: `false`).
 - `noprofile` (Boolean): Turn on/off noprofile parameter (default: `true`).
 - `executionpolicy` (Enum): Run powershell with specified executionpolicy (default: System default). Valid enum values are `Restricted`, `AllSigned`, `RemoteSigned`, `Unrestricted`, `Bypass`, `Undefined`.
 - `PSCore` (Boolean) : Turn on/off 'pwsh' the executable for PowerShell Core as opposed to Windowes PowerShell (default: 'false').
 - `path` (String): A custom path to the PowerShell executable (e.g. a portable `pwsh` build). When set, it is used instead of `powershell`/`pwsh`.
 - `env` (Object): Environment variables to set in the PowerShell process. They are merged into the current `process.env`.
 - `cwd` (String): The working directory of the PowerShell process (default: `process.cwd()`).

To run a script file, pass its path (and arguments) as input, e.g. `new PowerShell("./script.ps1 -Name 'Alice'")`. Relative paths are resolved against the working directory. If the path contains spaces, quote it and use the call operator: `& './my script.ps1'`.
- **Function** `cb`: The callback function (optional), called with `(err, stdout, stderr, code)`.

### `kill(signal)` <sup><small><kbd>function</kbd></small></sup>

Terminates the running PowerShell process.

#### Params
- **String** `signal`: The signal to send (default: `"SIGTERM"`).

#### Return
- **Boolean** `true` if the signal was sent, `false` otherwise.

### `promise(input, opt)` <sup><small><kbd>function</kbd></small></sup>

PowerShell.promise Runs the command and returns a promise, so the output can be used with `await`.

#### Params
- **String** `input`: The command or PowerShell script to execute.
- **Object** `opt`: The same options the `PowerShell` constructor accepts.

#### Return
- **Promise** A promise resolving with an object containing `output` (stdout), `errorOutput` (stderr) and `code` (the exit code). It rejects if the process cannot be started or exits with a non-zero code; the error has the same `output`, `errorOutput` and `code` fields.

