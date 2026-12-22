import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test, { type TestContext } from "node:test";
import { npmInvocation } from "./admission-install-fixtures.ts";

const root = resolve(import.meta.dirname, "..");
const baselineTag = "v2026.12.14";
const artifactHash = "ba6b728377b052b311e14c33002e6b401becdfde903135b734aa579f9da1648c";
const latestArtifactTag = "v2026.12.16";
const latestArtifactHash = "ffcd12a8c6eec1a468aa50eba1c98ea38c637d039c5d2a103d52ce95859a10bb";
const ownHeadingVersions = ["2026.11.29", "2026.11.19", "2026.11.16"];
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
function run(script: string, args: string[] = [], extraEnv: NodeJS.ProcessEnv = {}, direct = false) {
  const [bin, ...configured] = manifest.scripts[script].split(" ");
  if (direct) configured[0] = fileURLToPath(import.meta.resolve("pm-changelog/cli"));
  const result = spawnSync(bin === "node" ? process.execPath : bin, [...configured, "--no-verify-remote-release-tags", ...args], {
    cwd: root, env: { ...childEnv, ...extraEnv }, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  });
  assert.ifError(result.error);
  return result;
}

// Each hash covers the own-tag heading followed by the exact published body.
const expected = new Map([
  ["2026.12.14", "bdc4d16dbced58aa886e2b957cdec6305f564f193886eae529f27eb9b836ba74"],
  ["2026.12.13", "9964af8bb88daec425b61644ee6a66afd020b1ce267651ec31c9674eff8780bf"],
  ["2026.12.12", "60cdaf3152f948294387a8b337cc3b04c6cb02e0bc3420c05060b7f3a87b7b12"],
  ["2026.12.11", "763a3bc956345c6ee58dc39e849daf221d1a85fc4eddfeaf6b268d0a8b53c391"],
  ["2026.12.10", "e2df1311448b1dccf1545106645651a4d5d0f62d6d7ebdd8291041ae2dcdf056"],
  ["2026.12.9", "6903ebdd3b36518835e924b23c709bb1af0cea44556816d282f9729e94ddb9d4"],
  ["2026.12.8", "8590fbb4f2db7a5fefb9ec9ea257dbd1189e8a51e68e995e35afd373e87f8bf7"],
  ["2026.12.5", "c6dbf54c816c14e3f4d45ea4baa8e535091c8dd6fc8b0d135f853685e7810f2f"],
  ["2026.12.4", "a893319ecb24067519dd88d629fd226f7f109a95c36049031e4b88f35ba6e65b"],
  ["2026.11.29", "20ce7e748f25ab67ac9bd75830a2997ccb12c5c3d8baa88c5ace04e706f590fb"],
  ["2026.11.26", "2cca1cbc58edad712a96b3c3ec5cf704afcc9c72a9c5cc7046f63ef04b08d93a"],
  ["2026.11.25", "8f0ec7d7a04cee66cb14006ebf7a270dacb898f3b8d302883ea34184aefa3054"],
  ["2026.11.24", "060622acd844c92420113efa13e50841c50004388dc6a177443114fd15081035"],
  ["2026.11.19", "9949286241c3c2a34c6e218fafec57ee9129123cadbf62c14739d5e2d7676975"],
  ["2026.11.16", "e5cd34c968f4b332d38aa3117c7bffdec42fe2f619de6c43e569d583cdf8e787"],
  ["2026.11.7", "404048a1e67d6a449973436113489382461260f8566eaa58e8e5646844ea42f6"],
  ["2026.11.6", "bba66a73fa4806926714bcacf0967b07610a984bf1c33274769773008b4172cb"],
  ["2026.11.4", "21e5ef4b7cbd858bf2a0969e7f280909727fc83809b87039721b64410f80d241"],
  ["2026.10.31", "99447a739f07c0dd6449f90a6508e8936e9769c081049ce9da6444e4b486c9ef"],
  ["2026.10.30", "b9ce0fe13cd66701eedc317e6a5d5e1945a7e6e69c2db38246ddacf6a7ace00c"],
  ["2026.10.29", "263cee935dbbdd89c19fe0e1bdff04b91a0265fdd86944356d42181b2e256391"],
  ["2026.10.28", "b464ee23beb8e33ded324595e3cc04d9f524025716fb297c11c06288c3c22b1a"],
]);
const shallow = spawnSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: root, encoding: "utf8" });
const tags = spawnSync("git", ["tag", "--list"], { cwd: root, encoding: "utf8" });
const availableTags = new Set(tags.stdout?.split(/\s+/u));
const missingHistory = shallow.stdout?.trim() === "false"
  && [...expected.keys()].every(version => availableTags.has(tagFor(version)))
  ? false
  : "release tag integration requires a full checkout with release tags";
const current = sections(changelog);

/** Convert the tagged release day into the byte spelling used in the changelog. */
function releaseHeading(version: string): string {
  return `## ${version} - ${tagFor(version).slice(1).replaceAll(".", "-")}`;
}

/** Compare a full section to its offline registry-derived digest and its tag heading. */
function assertSection(actual: ReturnType<typeof sections>, version: string): void {
  const section = actual.get(version);
  assert.ok(section, `missing section ${version}`);
  assert.equal(section.heading.toString("utf8"), releaseHeading(version), `heading for ${version}`);
  assert.equal(createHash("sha256").update(section.heading).update(section.body).digest("hex"),
    expected.get(version), `published body for ${version}`);
}

test("the release tags independently verify the registry baseline and offline section digests", { skip: missingHistory }, () => {
  const baseline = taggedChangelog(baselineTag);
  assert.equal(createHash("sha256").update(baseline).digest("hex"), artifactHash);
  const published = sections(baseline);
  assert.equal(published.size, expected.size);
  for (const [version, section] of published) {
    const own = sections(taggedChangelog(tagFor(version))).get(version);
    if (version === "2026.10.30" || version === "2026.10.31") {
      assert.equal(own, undefined, version);
      const day = execFileSync("git", ["show", "-s", "--format=%cs", `refs/tags/${tagFor(version)}`],
        { cwd: root, encoding: "utf8" }).trim();
      assert.equal(section.heading.toString("utf8"), `## ${version} - ${day}`);
    } else {
      assert.equal(own?.heading.toString("utf8"), releaseHeading(version), version);
    }
    const heading = Buffer.from(releaseHeading(version));
    assert.equal(createHash("sha256").update(heading).update(section.body).digest("hex"), expected.get(version), version);
  }
});

/** Read published bullets with the same trailing whitespace tolerance as the release watch. */
function bullets(markdown: string): string[] {
  return markdown.split(/\r?\n/u).filter(line => line.startsWith("- ")).map(line => line.trimEnd());
}

/** Refuse duplicate list entries in a release even when their Markdown escapes differ. */
function assertNoDuplicateBullets(markdown: Buffer): void {
  for (const section of markdown.toString("utf8").split(/^## /mu).slice(1)) {
    const seen = new Set<string>();
    const heading = section.split("\n", 1)[0];
    for (const bullet of bullets(section)) {
      const unescaped = bullet.replace(/\\([!-/:-@\x5b-`{-~])/gu, "$1");
      assert.ok(!seen.has(unescaped), `${heading} repeats ${unescaped}`);
      seen.add(unescaped);
    }
  }
}

test("#199 retains every bullet in the two verified npm releases", {
  skip: missingHistory || (!availableTags.has(latestArtifactTag) && "the verified latest artifact tag is required"),
}, () => {
  for (const [tag, hash, bulletCount] of [
    [baselineTag, artifactHash, 120],
    [latestArtifactTag, latestArtifactHash, 121],
  ] as const) {
    const artifact = taggedChangelog(tag);
    assert.equal(createHash("sha256").update(artifact).digest("hex"), hash);
    let count = 0;
    for (const [version, published] of sections(artifact)) {
      const actual = current.get(version);
      assert.ok(actual, version);
      const originalBullets = bullets(published.body.toString("utf8"));
      count += originalBullets.length;
      assert.deepEqual(bullets(actual.body.toString("utf8")), originalBullets, version);
      assert.deepEqual(actual.body, published.body, version);
      if (tag === latestArtifactTag) assert.deepEqual(actual.heading, published.heading, version);
    }
    assert.equal(count, bulletCount, tag);
  }
});

test("#199 has no duplicate bullets after decoding CommonMark punctuation escapes", () => {
  assertNoDuplicateBullets(changelog);
  assert.throws(() => assertNoDuplicateBullets(Buffer.from("## Unreleased\n- item.\n- item\\.\n")), /repeats/u);
});

for (const version of expected.keys()) {
  /** Check both independent sources for this version. */
  test(`${version} keeps the original heading and the npm-published body`, () => {
    assertSection(current, version);
  });
}

test("all published sections keep their order and the already published closures occur once", () => {
  assert.deepEqual([...current.keys()].filter(version => expected.has(version)), [...expected.keys()]);
  for (const number of [145, 116, 89, 98, 100, 101]) {
    const link = `/issues/pm-jev-github-21e139da0658-${number}.toon`;
    assert.equal(changelog.toString("utf8").split(link).length - 1, 1, link);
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
      tag: version === "2026.11.26" ? "v2026.11.26" : baselineTag,
      ...(ownHeadingVersions.includes(version) ? { headingTag: tagFor(version) } : {}),
      relocateDisplacedEntries: {},
    }, version);
  }
});

/** Add a pending entry while retaining every release section byte for byte. */
function withPendingEntry(markdown: string): string {
  const unreleased = /^## Unreleased\n/mu;
  const pending = "## Unreleased\n\n- Pending-only test entry.\n";
  if (unreleased.test(markdown)) return markdown.replace(unreleased, pending);
  return markdown.replace(/^## \d+\.\d+\.\d+(?:-\d+)? - /mu, `${pending}\n$&`);
}

test("full generation writes and checks the same corrected bytes", { timeout: 420_000, skip: missingHistory }, t => {
  const directory = scratch(t);
  const output = join(directory, "CHANGELOG.md");
  const args = ["--output", output];
  const wrongHeading = changelog.toString("utf8").replace("## 2026.11.29 - 2026-11-29", "## 2026.11.29 - 2026-12-01");
  writeFileSync(output, wrongHeading);
  const drift = run("changelog:check", [...args, "--json"]);
  assert.equal(drift.status, 1, drift.stderr);
  const failure = JSON.parse(drift.stdout) as { changed: boolean; drift: { changed_releases: string[] } };
  assert.equal(failure.changed, true);
  assert.ok(failure.drift.changed_releases.some(heading => heading.includes("2026.11.29")));
  assert.equal(readFileSync(output, "utf8"), wrongHeading, "check must be read only");

  const first = run("changelog:full", args);
  assert.equal(first.status, 0, first.stderr);
  const generated = readFileSync(output);
  const nativePreview = run("changelog:full", [...args, "--stdout"], {}, true);
  assert.equal(nativePreview.status, 0, nativePreview.stderr);
  assert.deepEqual(Buffer.from(nativePreview.stdout), generated);
  assertNoDuplicateBullets(generated);
  for (const version of expected.keys()) assertSection(sections(generated), version);
  const second = run("changelog:full", args);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(readFileSync(output), generated);
  const staleHeadings = generated.toString("utf8")
    .replace("## 2026.11.29 - 2026-11-29", "## 2026.11.29 - 2026-12-01")
    .replace("## 2026.11.19 - 2026-11-19", "## 2026.11.19 - 2026-11-20")
    .replace("## 2026.11.16 - 2026-11-16", "## 2026.11.16 - 2026-11-17");
  writeFileSync(output, staleHeadings);
  const corrected = run("changelog:full", [...args, "--json"]);
  assert.equal(corrected.status, 0, corrected.stderr);
  const correctedReceipt = JSON.parse(corrected.stdout) as { changed: boolean; action: string };
  assert.equal(correctedReceipt.changed, true);
  assert.equal(correctedReceipt.action, "replaced");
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

  const crlf = generated.toString("utf8").replaceAll("\n", "\r\n");
  writeFileSync(output, crlf);
  const windowsCheck = run("changelog:check", [...args, "--check-pending"]);
  assert.equal(windowsCheck.status, 0, windowsCheck.stderr);
  assert.equal(readFileSync(output, "utf8"), crlf);
  const pendingEdit = withPendingEntry(generated.toString("utf8"));
  assert.notEqual(pendingEdit, generated.toString("utf8"));
  assert.deepEqual(sections(Buffer.from(pendingEdit)), sections(generated));
  writeFileSync(output, pendingEdit);
  for (const mode of ["changelog:check", "changelog:full"]) {
    const flags = mode === "changelog:check" ? [] : ["--check-preview"];
    const pending = run(mode, [...args, ...flags, "--json"]);
    assert.equal(pending.status, 0, pending.stderr);
    const receipt = JSON.parse(pending.stdout) as { changed: boolean; classification: string; remedy: string };
    assert.equal(receipt.changed, false);
    assert.equal(receipt.classification, "pending_only");
    assert.ok(receipt.remedy);
    assert.equal(readFileSync(output, "utf8"), pendingEdit);
  }
  const humanCheck = run("changelog:check", args);
  assert.equal(humanCheck.status, 0, humanCheck.stderr);
  assert.match(humanCheck.stderr, /Drift classification: pending_only/u);
  assert.equal(readFileSync(output, "utf8"), pendingEdit);

  const strictPending = run("changelog:check", [...args, "--check-pending", "--json"]);
  assert.equal(strictPending.status, 1, strictPending.stderr);
  const strictReceipt = JSON.parse(strictPending.stdout) as { changed: boolean; drift: { changed_releases: string[] } };
  assert.equal(strictReceipt.changed, true);
  assert.ok(strictReceipt.drift.changed_releases.includes("Unreleased"));
});

test("prepend and release notes keep both sources in Markdown and JSON", { timeout: 240_000, skip: missingHistory }, t => {
  const prepend = run("changelog", ["--stdout"]);
  assert.equal(prepend.status, 0, prepend.stderr);
  const prepended = sections(Buffer.from(prepend.stdout));
  for (const version of expected.keys()) assertSection(prepended, version);

  const summary = join(scratch(t), "step-summary");
  const notes = run("release:notes", ["--release-version", "2026.11.29"], { GITHUB_STEP_SUMMARY: summary });
  assert.equal(notes.status, 0, notes.stderr);
  assertSection(sections(Buffer.from(notes.stdout)), "2026.11.29");
  assert.equal(readFileSync(summary, "utf8"), notes.stdout.trimEnd() + "\n");

  const structured = run("changelog:full", ["--format", "JSON"]);
  assert.equal(structured.status, 0, structured.stderr);
  const document = JSON.parse(structured.stdout) as {
    releases: { heading: string; version: string }[];
    published_section_overrides: { version: string; markdown: string; tag: string; headingTag?: string }[];
  };
  for (const version of expected.keys()) {
    assert.equal(document.releases.find(release => release.version === version)?.heading, releaseHeading(version).slice(3));
  }
  for (const { version, markdown } of document.published_section_overrides) {
    assertSection(sections(Buffer.from(markdown)), version);
  }

  const direct = run("changelog:full", ["--format", "JSON"], {}, true);
  assert.equal(direct.status, 0, direct.stderr);
  const native = JSON.parse(direct.stdout) as typeof document;
  for (const version of ownHeadingVersions) {
    const selected = native.published_section_overrides.find(entry => entry.version === version);
    assert.equal(selected?.tag, baselineTag, version);
    assert.equal(selected.headingTag, tagFor(version), version);
    assert.equal(native.releases.find(release => release.version === version)?.heading, releaseHeading(version).slice(3));
  }
  assert.deepEqual(native.published_section_overrides, document.published_section_overrides);
  assert.deepEqual(native.releases.filter(release => release.version !== "2026.11.26"),
    document.releases.filter(release => release.version !== "2026.11.26"));

  const summaryRows = run("changelog:full", ["--summary", "--format=json"]);
  assert.equal(summaryRows.status, 0, summaryRows.stderr);
  const { entries } = JSON.parse(summaryRows.stdout) as { entries: typeof document.releases };
  for (const version of ownHeadingVersions) {
    const rows = entries.filter(entry => entry.version === version);
    assert.ok(rows.length, version);
    for (const row of rows) assert.equal(row.heading, releaseHeading(version).slice(3));
  }
});

test("the npm archive contains the restored changelog", t => {
  const directory = scratch(t);
  const args = ["pack", "--ignore-scripts", "--json", "--pack-destination", directory];
  const npm = process.platform === "win32" ? npmInvocation("npm", args) : { bin: "npm", args };
  const output = execFileSync(npm.bin, npm.args, { cwd: root, env: childEnv, encoding: "utf8" });
  const [artifact] = JSON.parse(output) as { filename: string }[];
  const archived = execFileSync("tar", ["-xOf", join(directory, artifact.filename), "package/CHANGELOG.md"]);
  const packed = sections(archived);
  for (const version of expected.keys()) assertSection(packed, version);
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

  const missing = render(["--check-pending", "--json"]);
  assert.equal(missing.status, 1, missing.stderr);
  assert.equal((JSON.parse(missing.stdout) as { changed: boolean }).changed, true);
  const missingText = render(["--check-pending"]);
  assert.equal(missingText.status, 1, missingText.stderr);
  assert.match(missingText.stderr, /Changelog is out of date/u);
  const created = render(["--json"]);
  assert.equal(created.status, 0, created.stderr);
  assert.equal((JSON.parse(created.stdout) as { action: string }).action, "created");

  writeFileSync(output, "# Changelog\n\n## 2026.12.16 - 2026-12-16\n\nAltered.\n");
  const prepend = render(["--mode", "prepend", "--json"]);
  assert.equal(prepend.status, 0, prepend.stderr);
  assert.equal((JSON.parse(prepend.stdout) as { action: string }).action, "unchanged");
  assert.match(readFileSync(output, "utf8"), /^Altered\.$/mu);
  const regenerated = render([]);
  assert.equal(regenerated.status, 0, regenerated.stderr);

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
  for (const flags of [["--unknown-flag"], ["--stdout", "--unknown-flag"], ["--format=json", "--unknown-flag"]]) {
    const invalid = render(flags);
    assert.equal(invalid.status, 1, invalid.stderr);
    assert.match(invalid.stderr, /Unknown option/u);
  }
  const missingFormat = render(["--format"]);
  assert.equal(missingFormat.status, 1, missingFormat.stderr);
  assert.match(missingFormat.stderr, /--format requires a value/u);
  assert.equal(render(["--check"]).status, 0);
  writeFileSync(output, "# Changelog\n\n## 2026.11.30 - 2026-11-30\n\nNo changes.\n");
  const headingOnly = render(["--version", "2026.11.29", "--date", "2026-12-01", "--json"]);
  assert.equal(headingOnly.status, 0, headingOnly.stderr);
  const written = JSON.parse(headingOnly.stdout) as { changed: boolean; action: string };
  assert.equal(written.changed, true);
  assert.equal(written.action, "replaced");
  assert.match(readFileSync(output, "utf8"), /^## 2026\.11\.29 - 2026-12-01$/mu);
});

test("explicit dates stay consistent across tracker-only Markdown and JSON", t => {
  const directory = scratch(t);
  const input = join(directory, "items.json");
  const items = JSON.stringify([{ title: "Explicit date fixture", type: "Issue", status: "closed" }]);
  writeFileSync(input, items);
  const flags = ["--version", "2026.11.26", "--date", "2026-11-27", "--include-empty"];
  const launcher = join(root, "scripts", "pm-changelog.ts");

  const markdown = execFileSync(process.execPath, [launcher, "--input", input, ...flags, "--stdout"],
    { cwd: directory, env: childEnv, encoding: "utf8" });
  assert.match(markdown, /^## 2026\.11\.26 - 2026-11-27$/mu);

  for (const [options, key] of [[["--format=json"], "releases"], [["--summary", "--format=json"], "entries"]] as const) {
    const json = execFileSync(process.execPath, [launcher, "--input", input, ...flags, ...options],
      { cwd: directory, env: childEnv, encoding: "utf8" });
    const parsed = JSON.parse(json) as Record<string, { heading: string }[]>;
    assert.deepEqual(parsed[key].map(row => row.heading), ["2026.11.26 - 2026-11-27"]);
  }
});

test("JSON summaries require a verified source before replacing tracker-window dates", { skip: missingHistory }, () => {
  const format = ["--summary", "--format=json"];
  const flags = ["--release-version", "2026.11.29", ...format];

  /** Read the nonempty set of headings from the summary of the requested release. */
  function headings(output: string): string[] {
    const { entries } = JSON.parse(output) as { entries: { version: string; heading: string }[] };
    const selected = entries.filter(row => row.version === "2026.11.29");
    assert.ok(selected.length > 0);
    return [...new Set(selected.map(row => row.heading))];
  }

  const verified = run("release:notes", flags);
  assert.equal(verified.status, 0, verified.stderr);
  assert.deepEqual(headings(verified.stdout), ["2026.11.29 - 2026-11-29"]);

  const unverified = run("release:notes", [...flags, "--history-path", "README.md"]);
  assert.equal(unverified.status, 1, unverified.stdout);
  assert.equal(unverified.stdout, "");
  const { error } = JSON.parse(unverified.stderr) as { error: { code: string; message: string } };
  assert.equal(error.code, "INVALID_PUBLISHED_SECTION_OVERRIDE");
  assert.match(error.message, /Tag v2026\.12\.14 does not publish a usable section for 2026\.11\.29/u);

  const stdinSummary = execFileSync(process.execPath, [
    join(root, "scripts", "pm-changelog.ts"), "--stdin", "--version", "2026.11.26",
    "--date", "2026-11-27", "--include-empty", "--all-release-tags", "--no-verify-remote-release-tags",
    ...format,
  ], { cwd: root, env: childEnv, encoding: "utf8", input: '[{"title":"Explicit date fixture","type":"Issue","status":"closed"}]' });
  const { entries } = JSON.parse(stdinSummary) as { entries: { version: string; heading: string }[] };
  assert.deepEqual(entries.filter(row => row.version === "2026.11.26").map(row => row.heading), [releaseHeading("2026.11.26").slice(3)]);
});

for (const version of ["2026.11.29", "2026.11.26"]) {
  for (const selector of [["--release-version", version], [`--release-version=${version}`]]) {
    test(`single-release summary uses the verified heading with ${selector.join(" ")}`, { skip: missingHistory }, () => {
      const result = spawnSync(process.execPath, [
        join(root, "scripts", "pm-changelog.ts"), ...selector, "--summary", "--format=json",
        "--pm-root", ".agents/pm", "--pm-bin", "./node_modules/.bin/pm",
        "--pm-arg=--output-budget", "--pm-arg=unbounded", "--pm-arg=--output-limit", "--pm-arg=unbounded",
        "--status", "closed,in_progress", "--respect-item-release", "--dependency-updates",
      ], { cwd: root, env: childEnv, encoding: "utf8" });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      const { entries } = JSON.parse(result.stdout) as { entries: { version: string; heading: string }[] };
      const headings = new Set(entries.filter(row => row.version === version).map(row => row.heading));
      assert.deepEqual([...headings], [releaseHeading(version).slice(3)]);
    });
  }
}

test("accepted pending-only drift reports an unchanged file action", t => {
  const directory = scratch(t);
  const input = join(directory, "items.json");
  const output = join(directory, "CHANGELOG.md");
  const workflow = join(directory, "step-output");
  const release = "# Changelog\n\n## 2026.12.16 - 2026-12-16\n\nNo changes.\n";
  const original = withPendingEntry(release);
  assert.notEqual(original, release);
  writeFileSync(input, "[]");
  writeFileSync(output, original);

  for (const mode of ["--check", "--check-preview"]) {
    writeFileSync(workflow, "");
    const result = spawnSync(process.execPath, [
      join(root, "scripts", "pm-changelog.ts"), "--input", input, "--output", output,
      "--version", "2026.12.16", "--date", "2026-12-16", "--include-empty",
      mode, "--json", "--github-output",
    ], { cwd: directory, env: { ...childEnv, GITHUB_OUTPUT: workflow }, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const receipt = JSON.parse(result.stdout) as { changed: boolean; action: string; classification: string };
    assert.equal(receipt.classification, "pending_only");
    assert.equal(receipt.changed, false);
    assert.equal(receipt.action, "unchanged");
    assert.match(readFileSync(workflow, "utf8"), /^action=unchanged\nchanged=false$/mu);
    assert.equal(readFileSync(output, "utf8"), original);
  }
});

test("no-check-diff suppresses stderr drift and preserves linked JSON rows", t => {
  const directory = scratch(t);
  const input = join(directory, "items.json");
  const output = join(directory, "CHANGELOG.md");
  writeFileSync(input, JSON.stringify([
    { title: "[One](https://example.com/one)", type: "Issue", status: "closed" },
    { title: "[Two](https://example.com/two)", type: "Issue", status: "closed" },
  ]));
  const original = "# Changelog\n\n## Unreleased\n\n### Closed\n\n"
    + "- Closed: \\[Two\\](https://example.com/two)\n- Closed: \\[One\\](https://example.com/one)\n";
  writeFileSync(output, original);
  const args = [
    join(root, "scripts", "pm-changelog.ts"), "--input", input, "--output", output,
    "--check-pending", "--json",
  ];
  const options = { cwd: directory, env: childEnv, encoding: "utf8" } as const;
  const normal = spawnSync(process.execPath, args, options);
  const quiet = spawnSync(process.execPath, [...args, "--no-check-diff"], options);
  assert.equal(normal.status, 1, normal.stderr);
  assert.equal(quiet.status, 1, quiet.stderr);

  const receipt = JSON.parse(normal.stdout) as { changed: boolean; drift: { rows: { text?: string }[] } };
  assert.equal(receipt.changed, true);
  assert.deepEqual(receipt.drift.rows.map(row => row.text).sort(), [
    "Closed: \\[One\\](https://example.com/one)",
    "Closed: \\[Two\\](https://example.com/two)",
  ]);
  assert.deepEqual(JSON.parse(quiet.stdout), receipt);
  assert.match(normal.stderr, /^Drift:/mu);
  assert.doesNotMatch(quiet.stderr, /^Drift:/mu);
  assert.equal(readFileSync(output, "utf8"), original);
});
