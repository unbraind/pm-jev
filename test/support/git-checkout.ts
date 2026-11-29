import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { join } from "node:path";

/** Pin Git and its descendants to this checkout, including its own index, objects and configuration. */
export function checkoutEnv(cwd: string): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^git_/i.test(key)) delete env[key];
  return { ...env, GIT_DIR: join(cwd, ".git"), GIT_WORK_TREE: cwd, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" };
}

/** Update the native environment used by Git subprocesses whose caller omits an explicit env. */
function applyGitEnv(source: NodeJS.ProcessEnv): void {
  const keys = new Set([...Object.keys(process.env), ...Object.keys(source)]);
  for (const key of keys) {
    if (!/^git_/i.test(key)) continue;
    const value = source[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

/** Run synchronous in-process consumers (and the Git processes they spawn) inside a fresh repository. */
export function withGitCheckout<T>(prefix: string, use: (cwd: string) => T): T {
  const cwd = mkdtempSync(join(tmpdir(), prefix));
  const previous = { ...process.env };
  try {
    applyGitEnv(checkoutEnv(cwd));
    execFileSync("git", ["-c", "init.defaultBranch=main", "init", "-q"], { cwd });
    return use(cwd);
  } finally {
    applyGitEnv(previous);
    rmSync(cwd, { recursive: true, force: true });
  }
}

/** Read back fixture state with an independent Git process and no inherited repository selectors. */
export function readLocalGit(cwd: string, args: string[]): string {
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" };
  return execFileSync("git", ["--git-dir", join(cwd, ".git"), "--work-tree", cwd, ...args], { cwd, env, encoding: "utf8" });
}
