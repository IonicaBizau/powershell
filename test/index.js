"use strict";

const test = require("node:test")
    , assert = require("node:assert")
    , path = require("path")
    , os = require("os")
    , fs = require("fs")
    , PowerShell = require("../lib")
    ;

const FAKE = path.join(__dirname, "fixtures", "fake-pwsh");
const skip = process.platform === "win32" && "the fake executable is a Node.js shebang script";

test("custom executable path and promise interface", { skip }, async () => {
    const { output, code } = await PowerShell.promise("echo 42", { path: FAKE, executionpolicy: "Bypass" });
    const res = JSON.parse(output);
    assert.strictEqual(code, 0);
    assert.deepStrictEqual(res.args, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", "& {echo 42}"]);
});

test("environment variables are merged into process.env", { skip }, async () => {
    const { output } = await PowerShell.promise("echo", { path: FAKE, env: { FOO: "bar" } });
    assert.deepStrictEqual(JSON.parse(output).env, { FOO: "bar", PATH: true });
});

test("cwd option", { skip }, async () => {
    const dir = fs.realpathSync(os.tmpdir());
    const { output } = await PowerShell.promise("./script.ps1", { path: FAKE, cwd: dir });
    assert.strictEqual(fs.realpathSync(JSON.parse(output).cwd), dir);
});

test("promise rejects on non-zero exit code", { skip }, async () => {
    await assert.rejects(PowerShell.promise("fail", { path: FAKE }), err => {
        assert.strictEqual(err.code, 3);
        assert.strictEqual(err.errorOutput, "something failed");
        assert.strictEqual(err.message, "something failed");
        return true;
    });
});

test("promise rejects when the executable does not exist", async () => {
    await assert.rejects(PowerShell.promise("echo", { path: path.join(__dirname, "does-not-exist") }), { code: "ENOENT" });
});

test("kill terminates the running process", { skip }, () => new Promise(resolve => {
    const ps = new PowerShell("sleep", { path: FAKE });
    ps.on("end", code => {
        assert.strictEqual(code, null);
        assert.strictEqual(ps.proc.signalCode, "SIGTERM");
        resolve();
    });
    setTimeout(() => assert.strictEqual(ps.kill(), true), 100);
}));
