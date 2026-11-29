import { testTime } from "./support/time.ts";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { PmClient } from "@unbrained/pm-cli/sdk";
import { syntheticCorpus } from "./evaluation-fixtures.ts";
import { project, trackerSnapshot, withoutGit } from "./fixtures.ts";

for (const [name, paths] of [["native", path], ["win32", path.win32]] as const) {
  test(`trackerSnapshot excludes only the root runtime directory with ${name} paths`, t => {
    const root = mkdtempSync(path.join(tmpdir(), "jev-snapshot-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const files = ["item.toon", "runtime/cache.json", "runtime/nested/usage.json", "runtime-notes/note.txt", "tasks/runtime/item.toon"];
    for (const file of files) {
      const target = path.join(root, ...file.split("/"));
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, file);
    }
    const before = trackerSnapshot(root, paths);
    const expected = Object.fromEntries([files[0], files[3], files[4]].map(file => [
      file.split("/").join(paths.sep), createHash("sha256").update(file).digest("hex"),
    ]));
    assert.deepEqual(before, expected);
    writeFileSync(path.join(root, "runtime", "cache.json"), "updated cache");
    assert.deepEqual(trackerSnapshot(root, paths), before);
    writeFileSync(path.join(root, "runtime-notes", "note.txt"), "updated note");
    const after = trackerSnapshot(root, paths);
    assert.notEqual(after[["runtime-notes", "note.txt"].join(paths.sep)], before[["runtime-notes", "note.txt"].join(paths.sep)]);
  });
}

for (const initialized of [false, true]) test(`fixtures own their temporary trackers inside a Git parent (tracker=${initialized})`, async () => {
  const parent = mkdtempSync(path.join(tmpdir(), "jev-parent-"));
  const parentGit = path.join(parent, ".git");
  const scope = {
    TMPDIR: parent, TMP: parent, TEMP: parent, PM_PATH: path.join(parent, ".agents/pm"),
    GIT_DIR: parentGit, GIT_WORK_TREE: parent, GIT_INDEX_FILE: path.join(parentGit, "custom-index"),
    GIT_COMMON_DIR: parentGit, GIT_OBJECT_DIRECTORY: path.join(parentGit, "objects"),
  };
  const saved = Object.keys(scope).map(key => [key, process.env[key]] as const);
  // Inspect each checkout independently of the repository scope inherited by the fixtures.
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" };
  try {
    execFileSync("git", ["init", parent], { env, stdio: "pipe" });
    if (initialized) {
      const pm = new PmClient({ cwd: parent, pmRoot: scope.PM_PATH, noExtensions: true, author: "fixture" });
      await withoutGit(parent, () => pm.init("parent", { defaults: true, agentGuidance: "skip" }));
      await pm.create({ type: "Task", title: "Parent sentinel" });
    }
    const before = trackerSnapshot(parent);
    const entries = readdirSync(parent).sort();
    Object.assign(process.env, scope);

    const fixture = await project();
    try {
      assert.equal(path.dirname(fixture.cwd), parent);
      assert.equal(fixture.pmRoot, path.join(fixture.cwd, ".agents/pm"));
      assert.ok(existsSync(path.join(fixture.pmRoot, "settings.json")));
      assert.equal((await fixture.pm.listAllComplete()).items.length, 0);
      for (const [key, value] of Object.entries(scope)) assert.equal(process.env[key], value);
    } finally { fixture.dispose(); }
    assert.deepEqual(readdirSync(parent).sort(), entries);
    assert.deepEqual(trackerSnapshot(parent), before);

    const corpus = await syntheticCorpus();
    try {
      assert.match(path.relative(parent, corpus.cwd).split(path.sep)[0], /^jev-evaluation-/);
      assert.equal(corpus.pmRoot, path.join(corpus.cwd, ".agents/pm"));
      const committed = execFileSync("git", ["--git-dir", path.join(corpus.cwd, ".git"), "show", "HEAD:.agents/pm/settings.json"], { cwd: corpus.cwd, env });
      assert.deepEqual(committed, readFileSync(path.join(corpus.pmRoot, "settings.json")));
      for (const [key, value] of Object.entries(scope)) assert.equal(process.env[key], value);
    } finally { corpus.dispose(); }
    assert.deepEqual(readdirSync(parent).sort(), entries);
    assert.deepEqual(trackerSnapshot(parent), before);
  } finally {
    for (const [key, value] of saved) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    rmSync(parent, { recursive: true, force: true });
  }
});

test("harness scale validates before spawning and rounds fractional milliseconds", () => {
  const saved = process.env.PM_TEST_TIME_SCALE;
  try {
    delete process.env.PM_TEST_TIME_SCALE;
    assert.equal(testTime(3), 3);
    process.env.PM_TEST_TIME_SCALE = "1.1";
    assert.equal(testTime(3), 4);
    for (const value of ["", "0", "-1", "NaN", "Infinity"]) {
      process.env.PM_TEST_TIME_SCALE = value;
      assert.throws(() => testTime(3), /PM_TEST_TIME_SCALE/);
    }
  } finally {
    if (saved === undefined) delete process.env.PM_TEST_TIME_SCALE;
    else process.env.PM_TEST_TIME_SCALE = saved;
  }
});
