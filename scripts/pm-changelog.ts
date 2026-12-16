/** Compose the published section bodies with their independently verified release headings. */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { formatChangelogDrift } from "pm-changelog";

const engine = fileURLToPath(import.meta.resolve("pm-changelog/cli"));

// The file generator can select v2026.11.26 directly. Its structured
// release rows still derive headings independently of the selected block.
const headings = new Map([
  ["2026.11.29 - 2026-12-01", "2026.11.29 - 2026-11-29"],
  ["2026.11.26 - 2026-11-27", "2026.11.26 - 2026-11-26"],
  ["2026.11.19 - 2026-11-20", "2026.11.19 - 2026-11-19"],
  ["2026.11.16 - 2026-11-17", "2026.11.16 - 2026-11-16"],
]);

interface Preview {
  output: string;
  mode: string;
  action: string;
  changed: boolean;
  markdown?: string;
  itemCount: number;
  excluded_non_change_count: number;
  bytes: number;
  check: boolean;
}

interface Projection {
  releases?: { heading: string }[];
  entries?: { heading: string }[];
  published_section_overrides?: { markdown: string }[];
}

/** Replace only level-two release headings whose artifact dates were corrected. */
function correctHeadings(markdown: string): string {
  return markdown.replace(/^## (.+)$/gmu,
    /** Keep every heading outside the reviewed list byte-identical. */
    (_line, heading: string) => `## ${headings.get(heading) ?? heading}`);
}

/** Apply the same heading selection to structured release documents and summaries. */
function correctProjection(output: string): string {
  const projection = JSON.parse(output) as Projection;
  for (const release of [...(projection.releases ?? []), ...(projection.entries ?? [])]) {
    release.heading = headings.get(release.heading) ?? release.heading;
  }
  for (const source of projection.published_section_overrides ?? []) {
    source.markdown = correctHeadings(source.markdown);
  }
  return JSON.stringify(projection, null, 2) + "\n";
}

/** Run the pinned generator with its existing diagnostics and option validation. */
function render(args: string[]): string | undefined {
  try {
    return execFileSync(process.execPath, [engine, ...args], {
      encoding: "utf8", stdio: ["inherit", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024,
    });
  } catch {
    // The generator has already emitted its diagnostic on stderr.
    process.exitCode = 1;
    return undefined;
  }
}

/** Resolve a workflow output path before any changelog write takes place. */
function workflowPath(args: string[], flag: string, variable: string): string | undefined {
  if (!args.includes(flag)) return undefined;
  const path = process.env[variable];
  if (!path) throw new Error(`${flag} requires the ${variable} environment variable`);
  return path;
}

/** Write the usual GitHub step outputs from the final, corrected file result. */
function writeGitHubOutput(path: string, preview: Preview): void {
  const fields = {
    output: preview.output,
    mode: preview.mode,
    action: preview.action,
    changed: preview.changed,
    item_count: preview.itemCount,
    excluded_non_change_count: preview.excluded_non_change_count,
    bytes: preview.bytes,
  };
  appendFileSync(path, Object.entries(fields).map(
    /** Keep the existing single-line workflow output field names. */
    ([key, value]) => `${key}=${value}\n`).join(""));
}

/** Let the engine classify pending-only drift using its original rendering and tag history. */
function acceptsPending(args: string[], preview: Preview, existing: string, raw: string): boolean {
  const directory = mkdtempSync(join(tmpdir(), "pm-jev-changelog-check-"));
  const staged = join(directory, "CHANGELOG.md");
  try {
    let source = existing;
    for (const [artifact, corrected] of headings) {
      if (raw.includes(`## ${artifact}\n`)) source = source.replace(`\n## ${corrected}\n`, `\n## ${artifact}\n`);
    }
    writeFileSync(staged, source, "utf8");
    return render(["--history-path", preview.output, ...args, "--output", staged, "--json"]) !== undefined;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Render once for the normal path and use the same corrected bytes for each output. */
function main(args: string[]): void {
  const format = args.reduce(
    /** Follow the generator's separate and equals spellings, using the last supplied format. */
    (value, arg, index) => arg === "--format" ? args[index + 1] ?? value
      : arg.startsWith("--format=") ? arg.slice("--format=".length) : value, "",
  );
  const projection = (args.includes("--changelog-json") || format.trim().toLowerCase() === "json")
    && !args.includes("--audit-evidence") && !args.includes("--help") && !args.includes("-h");
  if (projection || args.some(
    /** Leave reports without a changelog document to the upstream formatter. */
    arg => ["--summary", "--suggest-semver", "--audit-evidence", "--help", "-h"].includes(arg))) {
    const output = render(args);
    if (output !== undefined) process.stdout.write(projection ? correctProjection(output) : output);
    return;
  }

  const checkPreview = args.includes("--check-preview");
  const stdout = checkPreview || args.includes("--stdout");
  const check = args.includes("--check") || args.includes("--check-pending");
  const json = args.includes("--json");
  const workflowOutput = workflowPath(args, "--github-output", "GITHUB_OUTPUT");
  const workflowSummary = workflowPath(args, "--github-step-summary", "GITHUB_STEP_SUMMARY");
  const generatorArgs = args.filter(
    /** The workflow files must receive the corrected bytes and receipts. */
    arg => arg !== "--github-output" && arg !== "--github-step-summary");
  const output = render([...generatorArgs, stdout ? "--stdout" : "--check-preview", "--json"]);
  if (output === undefined) return;

  const preview = JSON.parse(output) as Preview & { markdown: string };
  const markdown = correctHeadings(preview.markdown);
  const existing = existsSync(preview.output) ? readFileSync(preview.output, "utf8") : undefined;
  const changed = existing !== markdown;
  const acceptedPending = !stdout && check && changed && !args.includes("--check-pending")
    && existing !== undefined && correctHeadings(existing) === existing
    && acceptsPending(generatorArgs, preview, existing, preview.markdown);
  const outOfDate = changed && !acceptedPending;
  if (!stdout || checkPreview || args.includes("--all-release-tags") || preview.mode === "prepend") {
    preview.changed = outOfDate;
    if (!changed) preview.action = "unchanged";
    else if (existing === undefined) preview.action = "created";
    else preview.action = preview.mode === "prepend" ? "inserted" : "replaced";
  }
  const receipt: Preview = {
    ...preview, markdown: stdout ? markdown : undefined, bytes: Buffer.byteLength(markdown), check: check || checkPreview,
  };

  if (!stdout && !check && changed) writeFileSync(preview.output, markdown, "utf8");
  if (workflowOutput) writeGitHubOutput(workflowOutput, receipt);
  if (workflowSummary) appendFileSync(workflowSummary, `${markdown.trimEnd()}\n`, "utf8");
  if (json) process.stdout.write(JSON.stringify(receipt) + "\n");
  else if (stdout) process.stdout.write(markdown);
  else if (!check) console.error(`Wrote ${preview.output}`);
  else console.error(`Changelog is ${outOfDate ? "out of date" : "up to date"}: ${preview.output}`);
  if (!stdout && check && outOfDate) {
    console.error(formatChangelogDrift(existing ?? "", markdown));
    process.exitCode = 1;
  }
}

main(process.argv.slice(2));
