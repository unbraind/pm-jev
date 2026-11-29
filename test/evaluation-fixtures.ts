import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createPmCliExpectedError, PmClient } from "@unbrained/pm-cli/sdk";
import { withoutGit } from "./fixtures.ts";
import { inspectSource } from "../tracker-evaluation.ts";
import { LOCAL_SOURCE_GUIDANCE, sourceFailureDetail } from "../source-diagnostics.ts";

/** Run fixture Git commands against the synthetic checkout, even inside another repository. */
function runFixtureGit(cwd: string, args: string[], input?: Buffer): Buffer {
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: devNull,
    GIT_DIR: resolve(cwd, ".git"),
    GIT_WORK_TREE: resolve(cwd),
  };
  const result = spawnSync("git", args, { cwd, env, input, timeout: 60_000, maxBuffer: 64 * 1024 * 1024 });
  if (result.status === 0 && !result.error) return result.stdout;
  const error = result.error as NodeJS.ErrnoException | undefined;
  const detail = sourceFailureDetail(["git", ...args].join(" "), error?.code, result.status, result.stderr?.toString() ?? "", result.signal);
  throw createPmCliExpectedError(`Public tracker inspection failed. ${detail}. ${LOCAL_SOURCE_GUIDANCE}`);
}

/** Inspect real git and tar while substituting only GitHub visibility for synthetic repositories. */
export function publicInspection(command: string, args: string[], cwd: string, input?: Buffer): Buffer {
  if (command === "gh") return Buffer.from('{"visibility":"PUBLIC"}');
  if (command === "git") return runFixtureGit(cwd, args, input);
  return inspectSource(command, args, cwd, input);
}
/** Initialize a committed synthetic fleet clone through real SDK writes. */
export async function syntheticCorpus(name = "pm-alpha") {
  const base = mkdtempSync(join(tmpdir(), "jev-evaluation-"));
  const cwd = join(base, "fleet", name);
  mkdirSync(cwd, { recursive: true });
  const pmRoot = join(cwd, ".agents/pm");
  const pm = new PmClient({ cwd, pmRoot, noExtensions: true, author: "fixture" });
  await withoutGit(cwd, () => pm.init("demo", { defaults: true, agentGuidance: "skip" }));
  const rows = JSON.parse(readFileSync(new URL("./fixtures/evaluation.json", import.meta.url), "utf8")) as Record<string, string | string[]>[];
  for (const row of rows) await pm.create(row);
  const git = (...args: string[]) => runFixtureGit(cwd, args).toString("utf8");
  git("init");
  git("remote", "add", "origin", `https://github.com/unbraind/${name}.git`);
  const commit = () => { git("add", ".agents/pm"); git("-c", "user.name=unbrained", "-c", "user.email=1153461+unbraind@users.noreply.github.com", "commit", "-m", "Synthetic tracker snapshot"); };
  commit();
  return { cwd, pmRoot, pm, git, commit, dispose: () => rmSync(base, { recursive: true, force: true }) };
}
