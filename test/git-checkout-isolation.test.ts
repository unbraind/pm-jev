import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { trackerSnapshot } from "./fixtures.ts";

const root = resolve(import.meta.dirname, "..");
const suites = [
  { suite: "prepare-merge-driver", pattern: "a full install registers", count: 1 },
  { suite: "verify-release-publish-attestation", pattern: "the entry path produces|only a shebang naming", count: 2 },
  { suite: "source-diagnostics", pattern: "empty git repository|git repository without origin|git ls-tree missing", count: 3 },
];

for (const { suite, pattern, count } of suites) {
  for (const explicit of [false, true]) {
    test(`${suite} preserves its Git parent with ${explicit ? "explicit checkout and index" : "only GIT_COMMON_DIR"}`,
      { skip: suite === "prepare-merge-driver" && process.platform === "win32" }, t => {
        const scratch = mkdtempSync(join(tmpdir(), "jev-git-isolation-"));
        t.after(() => rmSync(scratch, { recursive: true, force: true }));
        const parent = join(scratch, "parent");
        const temporary = join(parent, "temporary");
        mkdirSync(temporary, { recursive: true });
        const gitDir = join(parent, ".git");
        const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: scratch,
          GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" };
        const git = (...args: string[]) => execFileSync("git", args, { cwd: parent, env });
        git("init", "-q");
        // Git runs `maintenance run --auto --detach` after a commit. From Git 2.56 the detached run takes
        // .git/objects/maintenance.lock in the background, which races the parent snapshot below (ENOENT).
        git("config", "maintenance.auto", "false");
        git("remote", "add", "origin", "https://example.test/parent.git");
        writeFileSync(join(parent, "sentinel"), "parent index and object sentinel\n");
        git("add", "sentinel");
        git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", "commit", "-qm", "Parent sentinel");
        const before = trackerSnapshot(parent);
        const entries = readdirSync(parent, { recursive: true }).sort();

        const result = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap",
          `--test-name-pattern=${pattern}`, `test/${suite}.test.ts`], {
          cwd: root, encoding: "utf8", env: { ...env, TMPDIR: temporary, TMP: temporary, TEMP: temporary,
            PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1", PM_CLI_COMPILE_CACHE_DIR: join(scratch, "compile-cache"),
            GIT_COMMON_DIR: gitDir,
            ...(explicit && { GIT_DIR: gitDir, GIT_WORK_TREE: parent, GIT_INDEX_FILE: join(gitDir, "index"),
              GIT_OBJECT_DIRECTORY: join(gitDir, "objects") }) },
        });
        assert.deepEqual(trackerSnapshot(parent), before, "parent files changed during fixture setup, use or disposal");
        assert.deepEqual(readdirSync(parent, { recursive: true }).sort(), entries);
        assert.ifError(result.error);
        assert.equal(result.status, 0, result.stdout + result.stderr);
        assert.match(result.stdout, new RegExp(`^# pass ${count}$`, "m"), "every selected fixture must run");
      });
  }
}
