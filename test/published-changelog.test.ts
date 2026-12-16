import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test, { type TestContext } from "node:test";

const root = resolve(import.meta.dirname, "..");
const baselineTag = "v2026.12.14";
const artifactHash = "ba6b728377b052b311e14c33002e6b401becdfde903135b734aa579f9da1648c";
const changelog = readFileSync(join(root, "CHANGELOG.md"));
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  scripts: Record<string, string>;
  pmChangelog?: { publishedSectionOverrides?: Record<string, unknown> };
};

const childEnv: NodeJS.ProcessEnv = {
  ...process.env, NPM_CONFIG_USERCONFIG: devNull, npm_config_userconfig: devNull,
  PM_TELEMETRY_DISABLED: "1", PM_SENTRY_DISABLED: "1",
};
delete childEnv.NPM_TOKEN;
delete childEnv.NODE_AUTH_TOKEN;
delete childEnv.NPM_MEDIA_SERVER;

/** Read the changelog directly from a version tag. */
function taggedChangelog(tag: string): Buffer {
  return execFileSync("git", ["show", `refs/tags/${tag}:CHANGELOG.md`], { cwd: root });
}

/** Index the original heading and body bytes of each versioned section. */
function sections(markdown: Buffer): Map<string, { heading: Buffer; body: Buffer }> {
  const headings = [...markdown.toString("latin1").matchAll(/^## (?:(\d+\.\d+\.\d+) - |Unreleased\b).*$/gmu)];
  const versions = new Map<string, { heading: Buffer; body: Buffer }>();
  for (const [index, heading] of headings.entries()) {
    const version = heading[1];
    if (version === undefined) continue;
    assert.ok(!versions.has(version), `duplicate release section ${version}`);
    const bodyStart = heading.index + heading[0].length;
    versions.set(version, {
      heading: markdown.subarray(heading.index, bodyStart),
      body: markdown.subarray(bodyStart, headings[index + 1]?.index),
    });
  }
  return versions;
}

/** Resolve the historical tag spelling from the changelog's normalized version. */
function tagFor(version: string): string {
  const [year, month, day] = version.split(".");
  return `v${year}.${month.padStart(2, "0")}.${day.padStart(2, "0")}`;
}

/** Give each file-writing test an isolated directory and automatic cleanup. */
function scratch(t: TestContext): string {
  const directory = mkdtempSync(join(tmpdir(), "jev-published-changelog-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

/** Invoke a package-owned changelog entry point with the real generator and tracker. */
function run(script: string, args: string[] = [], extraEnv: NodeJS.ProcessEnv = {}) {
  const [bin, ...configured] = manifest.scripts[script].split(" ");
  const result = spawnSync(bin === "node" ? process.execPath : bin, [...configured, "--no-verify-remote-release-tags", ...args], {
    cwd: root, env: { ...childEnv, ...extraEnv }, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  });
  assert.ifError(result.error);
  return result;
}

const baseline = taggedChangelog(baselineTag);
const published = sections(baseline);
const expected = new Map([...published].map(([version, section]) => {
  const own = sections(taggedChangelog(tagFor(version))).get(version);
  if (version === "2026.10.30" || version === "2026.10.31") {
    assert.equal(own, undefined, version);
    const day = execFileSync("git", ["show", "-s", "--format=%cs", `refs/tags/${tagFor(version)}`],
      { cwd: root, encoding: "utf8" }).trim();
    assert.equal(section.heading.toString("utf8"), `## ${version} - ${day}`);
    return [version, section];
  }
  assert.ok(own, version);
  return [version, { heading: own.heading, body: section.body }];
}));
const current = sections(changelog);

/** Confirm the network-free test oracle is the file verified against the npm tarball. */
test("the baseline tag matches the integrity-verified registry changelog", () => {
  assert.equal(createHash("sha256").update(baseline).digest("hex"), artifactHash);
  assert.equal(published.size, 22);
});

for (const [version, section] of expected) {
  /** Check both independent sources for this version. */
  test(`${version} keeps the original heading and the npm-published body`, () => {
    assert.deepEqual(current.get(version)?.heading, section.heading, `heading for ${version}`);
    assert.deepEqual(current.get(version)?.body, section.body, `body for ${version}`);
  });
}

test("all published sections keep their order and the already published closures occur once", () => {
  assert.deepEqual([...current.keys()].filter(version => expected.has(version)), [...expected.keys()]);
  const publishedBodies = Buffer.concat([...published.values()].map(section => section.body)).toString("utf8");
  for (const number of [145, 116, 89, 98, 100, 101]) {
    const link = `/issues/pm-jev-github-21e139da0658-${number}.toon`;
    assert.equal(changelog.toString("utf8").split(link).length - 1, publishedBodies.split(link).length - 1, link);
  }
});

test("restored sections retain explicit, reviewed release tag sources", () => {
  const restored = [
    "2026.11.29", "2026.11.26", "2026.11.25", "2026.11.19", "2026.11.16",
    "2026.11.7", "2026.11.6", "2026.11.4", "2026.10.29", "2026.10.28",
  ];
  const overrides = manifest.pmChangelog?.publishedSectionOverrides;
  assert.ok(overrides);
  assert.deepEqual(Object.keys(overrides).sort(), restored.sort());
  for (const version of restored) {
    assert.deepEqual(overrides[version], {
      tag: version === "2026.11.26" ? "v2026.11.26" : baselineTag, relocateDisplacedEntries: {},
    }, version);
  }
});

test("full generation writes and checks the same corrected bytes", { timeout: 300_000 }, t => {
  const directory = scratch(t);
  const output = join(directory, "CHANGELOG.md");
  const args = ["--output", output, "--history-path", "CHANGELOG.md"];
  const wrongHeading = changelog.toString("utf8").replace("## 2026.11.29 - 2026-11-29", "## 2026.11.29 - 2026-12-01");
  writeFileSync(output, wrongHeading);
  const drift = run("changelog:check", [...args, "--json"]);
  assert.equal(drift.status, 1, drift.stderr);
  assert.equal((JSON.parse(drift.stdout) as { changed: boolean }).changed, true);
  assert.equal(readFileSync(output, "utf8"), wrongHeading, "check must be read only");

  const first = run("changelog:full", args);
  assert.equal(first.status, 0, first.stderr);
  const generated = readFileSync(output);
  for (const [version, section] of expected) assert.deepEqual(sections(generated).get(version), section, version);
  const second = run("changelog:full", args);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(readFileSync(output), generated);
  const receiptPath = join(directory, "step-output");
  const check = run("changelog:check", [...args, "--json", "--github-output"], { GITHUB_OUTPUT: receiptPath });
  assert.equal(check.status, 0, check.stderr);
  assert.match(readFileSync(receiptPath, "utf8"), /^changed=false$/mu);
  for (const mode of ["--check-preview", "--stdout"]) {
    const preview = run("changelog:full", [...args, mode, "--json"]);
    assert.equal(preview.status, 0, preview.stderr);
    const plan = JSON.parse(preview.stdout) as { changed: boolean; markdown: string };
    assert.equal(plan.changed, false);
    assert.equal(plan.markdown, generated.toString("utf8"));
  }

  const pendingEdit = generated.toString("utf8").replace("## Unreleased\n", "## Unreleased\n\n- Pending-only test entry.\n");
  assert.notEqual(pendingEdit, generated.toString("utf8"));
  writeFileSync(output, pendingEdit);
  const pending = run("changelog:check", args);
  assert.equal(pending.status, 0, pending.stderr);
  assert.equal(readFileSync(output, "utf8"), pendingEdit);
});

test("prepend and release notes keep both sources in Markdown and JSON", { timeout: 180_000 }, t => {
  const prepend = run("changelog", ["--stdout"]);
  assert.equal(prepend.status, 0, prepend.stderr);
  const prepended = sections(Buffer.from(prepend.stdout));
  for (const [version, section] of expected) assert.deepEqual(prepended.get(version), section, version);

  const summary = join(scratch(t), "step-summary");
  const notes = run("release:notes", ["--release-version", "2026.11.29"], { GITHUB_STEP_SUMMARY: summary });
  assert.equal(notes.status, 0, notes.stderr);
  assert.deepEqual(sections(Buffer.from(notes.stdout)).get("2026.11.29"), expected.get("2026.11.29"));
  assert.equal(readFileSync(summary, "utf8"), notes.stdout.trimEnd() + "\n");

  const structured = run("changelog:full", ["--format", "JSON"]);
  assert.equal(structured.status, 0, structured.stderr);
  const document = JSON.parse(structured.stdout) as {
    releases: { heading: string; version: string }[];
    published_section_overrides: { version: string; markdown: string }[];
  };
  for (const [version, section] of expected) {
    assert.equal(document.releases.find(release => release.version === version)?.heading, section.heading.toString("utf8").slice(3));
  }
  for (const { version, markdown } of document.published_section_overrides) {
    assert.deepEqual(sections(Buffer.from(markdown)).get(version), expected.get(version), version);
  }
});

test("the npm archive contains the restored changelog", t => {
  const directory = scratch(t);
  const output = execFileSync("npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", directory],
    { cwd: root, env: childEnv, encoding: "utf8" });
  const [artifact] = JSON.parse(output) as { filename: string }[];
  const archived = execFileSync("tar", ["-xOf", join(directory, artifact.filename), "package/CHANGELOG.md"]);
  const packed = sections(archived);
  for (const [version, section] of expected) assert.deepEqual(packed.get(version), section, version);
  assert.deepEqual(archived, changelog);
});

test("the launcher preserves read-only exports, creation, and refusal in a non-Git directory", t => {
  const directory = scratch(t);
  const input = join(directory, "items.json");
  const output = join(directory, "CHANGELOG.md");
  writeFileSync(input, "[]");
  const launcher = join(root, "scripts", "pm-changelog.ts");
  const args = ["--input", input, "--output", output, "--version", "2026.12.16", "--date", "2026-12-16", "--include-empty"];

  /** Use input records instead of a Git tracker to exercise the CLI's direct projections. */
  function render(flags: string[]) {
    return spawnSync(process.execPath, [launcher, ...args, ...flags], { cwd: directory, env: childEnv, encoding: "utf8" });
  }

  const missing = render(["--check-pending"]);
  assert.equal(missing.status, 1, missing.stderr);
  assert.match(missing.stderr, /out of date/u);
  const created = render(["--json"]);
  assert.equal(created.status, 0, created.stderr);
  assert.equal((JSON.parse(created.stdout) as { action: string }).action, "created");

  writeFileSync(output, "# Changelog\n\n## 2026.12.16 - 2026-12-16\n\nAltered.\n");
  const prepend = render(["--mode", "prepend", "--json"]);
  assert.equal(prepend.status, 0, prepend.stderr);
  assert.equal((JSON.parse(prepend.stdout) as { action: string }).action, "inserted");

  const summary = render(["--summary", "--format=json"]);
  assert.equal(summary.status, 0, summary.stderr);
  assert.deepEqual((JSON.parse(summary.stdout) as { entries: unknown[] }).entries, []);
  const document = render(["--changelog-json"]);
  assert.equal(document.status, 0, document.stderr);
  assert.match(document.stdout, /"releases"/u);
  const help = render(["--format=json", "--help"]);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /--changelog-json/u);
  const audit = render(["--audit-evidence", "--format=json"]);
  assert.equal(audit.status, 0, audit.stderr);
  assert.doesNotThrow(() => JSON.parse(audit.stdout));

  const missingSummary = spawnSync(process.execPath, [launcher, ...args, "--github-step-summary"], {
    cwd: directory, env: { ...childEnv, GITHUB_STEP_SUMMARY: "" }, encoding: "utf8",
  });
  assert.equal(missingSummary.status, 1);
  assert.match(missingSummary.stderr, /requires the GITHUB_STEP_SUMMARY/u);
  for (const flags of [["--unknown-flag"], ["--format=json", "--unknown-flag"]]) {
    const invalid = render(flags);
    assert.equal(invalid.status, 1, invalid.stderr);
    assert.match(invalid.stderr, /Unknown option/u);
  }
  const missingFormat = render(["--format"]);
  assert.equal(missingFormat.status, 1, missingFormat.stderr);
  assert.match(missingFormat.stderr, /--format requires a value/u);
  assert.equal(render(["--check"]).status, 0);
});
