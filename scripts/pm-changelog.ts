/** Run the repository changelog commands with their existing file and workflow receipts. */
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describeChangelogDrift, formatChangelogDrift } from "pm-changelog";
import type { ChangelogDriftResult } from "pm-changelog";

const engine = fileURLToPath(import.meta.resolve("pm-changelog/cli"));

interface Receipt {
  output: string;
  mode: string;
  action: string;
  changed: boolean;
  markdown?: string;
  itemCount: number;
  excluded_non_change_count: number;
  bytes: number;
  check: boolean;
  classification?: string;
  remedy?: string;
  message?: string;
  drift?: ChangelogDriftResult;
}

interface ProjectionRow {
  version: string;
  heading: string;
}

interface Projection {
  releases?: ProjectionRow[];
  entries?: ProjectionRow[];
  published_section_overrides?: { version: string; tag: string; headingTag?: string; markdown: string }[];
}

/** Preserve the generator's CRLF equivalence for file checks. */
function normalizeEndings(markdown: string): string {
  return markdown.replaceAll("\r\n", "\n");
}

/** Use the engine's verified archive heading for compact rows and own-tag replacement rows. */
function correctProjection(output: string, args: string[]): string {
  const projection = JSON.parse(output) as Projection;
  const releaseSelectors = [
    "--all-release-tags", "--until-release-tag", "--version", "--release-version", "--release-version-from-package",
  ];
  const selectsTags = args.some(
    /** Match the engine's release selectors in either argv spelling. */
    arg => releaseSelectors.includes(arg.split("=", 1)[0]));
  const document = projection.entries && selectsTags && !args.includes("--stdin")
    ? render([...args.filter(
      /** Request the verified archive receipts alongside the selected release rows. */
      arg => arg !== "--summary"), "--changelog-json"], true).stdout
    : output;
  const published = (JSON.parse(document || output) as Projection).published_section_overrides ?? [];
  const headings = new Map<string, string>();
  for (const { version, tag, headingTag, markdown } of published) {
    if ((headingTag ?? tag) === `v${version}`) {
      headings.set(version, markdown.split(/\r?\n/u, 1)[0].slice(3));
    }
  }
  for (const row of [...(projection.releases ?? []), ...(projection.entries ?? [])]) {
    row.heading = headings.get(row.version) ?? row.heading;
  }
  return JSON.stringify(projection, null, 2) + "\n";
}

/** Run the pinned generator with its existing diagnostics and option validation. */
function render(args: string[], quiet = false) {
  const result = spawnSync(process.execPath, [engine, ...args], {
    encoding: "utf8", stdio: ["inherit", "pipe", quiet ? "pipe" : "inherit"], maxBuffer: 64 * 1024 * 1024,
  });
  return result;
}

/** Find the last value supplied through any of the engine's option spellings. */
function argument(args: string[], flags: string[], fallback: string): string {
  return args.reduce(
    /** Keep separate and equals spellings in the engine's argument order. */
    (value, arg, index) => {
      const separator = arg.indexOf("=");
      if (separator >= 0 && flags.includes(arg.slice(0, separator))) return arg.slice(separator + 1);
      return flags.includes(arg) ? args[index + 1] ?? value : value;
    }, fallback);
}

/** Resolve a workflow output path before any changelog write takes place. */
function workflowPath(args: string[], flag: string, variable: string): string | undefined {
  if (!args.includes(flag)) return undefined;
  const path = process.env[variable];
  if (!path) throw new Error(`${flag} requires the ${variable} environment variable`);
  return path;
}

/** Write the usual GitHub step outputs from the final file result. */
function writeGitHubOutput(path: string, receipt: Receipt): void {
  const fields = {
    output: receipt.output,
    mode: receipt.mode,
    action: receipt.action,
    changed: receipt.changed,
    item_count: receipt.itemCount,
    excluded_non_change_count: receipt.excluded_non_change_count,
    bytes: receipt.bytes,
  };
  appendFileSync(path, Object.entries(fields).map(
    /** Keep the existing single-line workflow output field names. */
    ([key, value]) => `${key}=${value}\n`).join(""));
}

/** Use the engine's actual file writer or check on a temporary copy of the destination. */
function staged(args: string[], existing: string | undefined, write: boolean): Receipt | undefined {
  const directory = mkdtempSync(join(tmpdir(), "pm-jev-changelog-"));
  const file = join(directory, "CHANGELOG.md");
  try {
    if (existing !== undefined) writeFileSync(file, existing, "utf8");
    const result = render([...args, "--output", file, "--json"], !write);
    if (result.status !== 0) return undefined;
    const receipt = JSON.parse(result.stdout) as Receipt;
    if (write) receipt.markdown = readFileSync(file, "utf8");
    return receipt;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Use the native renderer with the repository's existing check and workflow output semantics. */
function main(args: string[]): void {
  const format = argument(args, ["--format"], "");
  const projection = (args.includes("--changelog-json") || format.trim().toLowerCase() === "json")
    && !args.includes("--audit-evidence") && !args.includes("--help") && !args.includes("-h");
  if (projection || args.some(
    /** Leave reports without a changelog document to the upstream formatter. */
    arg => ["--summary", "--suggest-semver", "--audit-evidence", "--help", "-h"].includes(arg))) {
    const result = render(args);
    process.exitCode = Number(result.status !== 0);
    if (result.status === 0) process.stdout.write(projection ? correctProjection(result.stdout, args) : result.stdout);
    return;
  }

  const checkPreview = args.includes("--check-preview");
  const stdout = checkPreview || args.includes("--stdout");
  const strict = args.includes("--check-pending");
  const check = strict || checkPreview || args.includes("--check");
  const json = args.includes("--json");
  const workflowOutput = workflowPath(args, "--github-output", "GITHUB_OUTPUT");
  const workflowSummary = workflowPath(args, "--github-step-summary", "GITHUB_STEP_SUMMARY");
  const generatorArgs = args.filter(
    /** Write the workflow files from the same plan as the output. */
    arg => arg !== "--github-output" && arg !== "--github-step-summary");

  const output = resolve(argument(args, ["--output", "-o"], "CHANGELOG.md"));
  const existing = existsSync(output) ? readFileSync(output, "utf8") : undefined;
  const write = !stdout && !check;
  let plan: Receipt | undefined;
  if (write) {
    plan = staged(generatorArgs, existing, true);
  } else {
    const generated = render([...generatorArgs, stdout ? "--stdout" : "--check-preview", "--json"]);
    if (generated.status === 0) plan = JSON.parse(generated.stdout) as Receipt;
  }
  if (plan?.markdown === undefined) {
    process.exitCode = 1;
    return;
  }

  const markdown = plan.markdown;
  const bytesChanged = existing !== markdown;
  const changed = write ? bytesChanged : normalizeEndings(existing ?? "") !== normalizeEndings(markdown);
  // The preview already distinguishes released drift. Ask for the full check
  // receipt only when that preview accepts a file whose content differs.
  const pending = check && !strict && changed && !plan.changed
    ? staged([...generatorArgs.filter(
      /** Run the comparison rather than another stdout preview. */
      arg => arg !== "--check-preview" && arg !== "--stdout"), "--check"], existing, false)
    : undefined;
  const filePlan = !stdout || checkPreview || args.includes("--all-release-tags") || plan.mode === "prepend";
  const receipt: Receipt = {
    ...plan, output, markdown: stdout ? markdown : undefined, bytes: Buffer.byteLength(markdown), check,
  };
  if (filePlan) {
    receipt.changed = changed && pending === undefined;
    if (!receipt.changed) receipt.action = "unchanged";
  }
  if (pending) {
    receipt.classification = pending.classification;
    receipt.remedy = pending.remedy;
    receipt.message = pending.message;
  }

  if (write && bytesChanged) writeFileSync(output, markdown, "utf8");
  if (workflowOutput) writeGitHubOutput(workflowOutput, receipt);
  if (workflowSummary) appendFileSync(workflowSummary, `${markdown.trimEnd()}\n`, "utf8");
  const driftOptions = { checkPending: strict };
  if (json && check && receipt.changed) receipt.drift = describeChangelogDrift(existing ?? "", markdown, driftOptions);
  if (json) process.stdout.write(JSON.stringify(receipt) + "\n");
  else if (stdout) process.stdout.write(markdown);
  else if (!check) console.error(`Wrote ${output}`);
  else console.error(receipt.message ?? `Changelog is ${receipt.changed ? "out of date" : "up to date"}: ${output}`);
  if (!stdout && check && receipt.changed) {
    if (!args.includes("--no-check-diff")) {
      console.error(formatChangelogDrift(existing ?? "", markdown, driftOptions));
    }
    process.exitCode = 1;
  }
}

main(process.argv.slice(2));
