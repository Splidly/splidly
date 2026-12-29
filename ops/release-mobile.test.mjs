import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = join(root, "ops/release-mobile.sh");
const eas = JSON.parse(readFileSync(join(root, "apps/mobile/eas.json"), "utf8"));
function execute(args, input = "", fail = false) {
  const directory = mkdtempSync(join(tmpdir(), "splidly-release-test-"));
  const log = join(directory, "calls.jsonl");
  try {
    const mock = join(directory, "pnpm");
    writeFileSync(mock, `#!/usr/bin/env node
const fs = require('node:fs');
fs.appendFileSync(process.env.RELEASE_TEST_LOG, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }) + '\\n');
process.exit(process.env.RELEASE_TEST_FAIL === 'true' ? 23 : 0);
`);
    chmodSync(mock, 0o755);
    const result = spawnSync("bash", [script, ...args], {
      cwd: tmpdir(), input, encoding: "utf8",
      env: { ...process.env, PATH: `${directory}:${process.env.PATH}`, NO_COLOR: "1",
        RELEASE_TEST_LOG: log, RELEASE_TEST_FAIL: String(fail) },
    });
    let calls = [];
    try { calls = readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    return { ...result, calls };
  } finally { rmSync(directory, { recursive: true, force: true }); }
}

test("routes every production action to the correct platform profile and environment", () => {
  for (const platform of ["ios", "android"]) {
    for (const action of ["config", "build", "build-submit", "submit"]) {
      const result = execute(["--platform", platform, "--action", action]);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.calls.length, 1);
      const { args, cwd } = result.calls[0];
      assert.equal(cwd, join(root, "apps/mobile"));
      assert.deepEqual(args.slice(0, 4), ["dlx", `eas-cli@${eas.cli.version}`, "env:exec", "production"]);
      assert.deepEqual(args.slice(5), ["--non-interactive"]);
      const tokens = args[4].trim().split(/\s+/);
      assert.equal(tokens.includes("--non-interactive"), action === "config");
      assert.deepEqual(tokens.slice(0, 3), ["env", "APP_ENV=production", `ANDROID_ENABLED=${platform === "android"}`]);
      const expectedProfile = action === "submit" || platform === "ios" ? "production" : "production-android";
      assert.equal(tokens[tokens.indexOf("--profile") + 1], expectedProfile);
      assert.equal(tokens[tokens.indexOf("--platform") + 1], platform);
      assert.equal(tokens[6], action === "build-submit" ? "build" : action);
      assert.equal(tokens.includes("--auto-submit-with-profile"), action === "build-submit");
      if (action === "build-submit") assert.equal(tokens.at(-1), "production");
      if (action === "submit") assert.equal(tokens.includes("--latest"), false);
    }
  }
});

test("both platforms run sequentially and stop after an EAS error", () => {
  const result = execute(["--platform", "both", "--action", "build"]);
  assert.equal(result.status, 0);
  assert.equal(result.calls.length, 2);
  assert.match(result.calls[0].args[4], /--platform ios/);
  assert.match(result.calls[1].args[4], /--platform android/);
  const failed = execute(["--platform", "both", "--action", "build-submit"], "", true);
  assert.equal(failed.status, 23);
  assert.equal(failed.calls.length, 1);
  assert.doesNotMatch(failed.stdout, /Done/);
});

test("interactive menus retry invalid choices and allow cancellation", () => {
  const result = execute([], "invalid\n2\n3\n");
  assert.equal(result.status, 0);
  assert.equal(result.calls.length, 2);
  assert.match(result.stdout, /Please enter/);
  for (const input of ["0\n", "", "2\n0\n"]) {
    const cancelled = execute([], input);
    assert.equal(cancelled.status, 0);
    assert.equal(cancelled.calls.length, 0);
  }
});

test("dry run and help never invoke EAS", () => {
  for (const args of [["--help"], ["--platform", "both", "--action", "build-submit", "--dry-run"]]) {
    const result = execute(args);
    assert.equal(result.status, 0);
    assert.equal(result.calls.length, 0);
  }
});

test("login needs no platform", () => {
  const result = execute(["--action", "login"]);
  assert.equal(result.status, 0);
  assert.deepEqual(result.calls[0].args, ["dlx", `eas-cli@${eas.cli.version}`, "login"]);
});

test("invalid arguments cannot become shell commands", () => {
  for (const args of [["--platform"], ["--unknown"], ["--action", "build", "--platform", "ios;false"],
    ["--action", "build;false", "--platform", "ios"]]) {
    const result = execute(args);
    assert.equal(result.status, 2);
    assert.equal(result.calls.length, 0);
  }
});

test("Android auto-submit profile targets internal testing", () => {
  assert.deepEqual(eas.submit.production.android, { track: "internal", releaseStatus: "completed" });
  assert.ok(eas.submit.production.ios.ascAppId);
});


test("mobile EAS scripts use terminal passthrough for env:exec", () => {
  const { scripts } = JSON.parse(readFileSync(join(root, "apps/mobile/package.json"), "utf8"));
  const wrapped = Object.values(scripts).filter(command => command.includes(" env:exec "));
  assert.ok(wrapped.length > 0);
  for (const command of wrapped) {
    assert.match(command, / env:exec --non-interactive production '/);
    const inner = command.split("'")[1];
    if (!inner.includes(" config ")) assert.doesNotMatch(inner, /--non-interactive/);
  }
});
