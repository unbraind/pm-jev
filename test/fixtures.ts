import { zstdDecompressSync } from "node:zlib";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path, { join } from "node:path";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createExtensionCommandSdk, PmClient } from "@unbrained/pm-cli/sdk";
import { createExtensionTestHarness, runRegisteredCommandForTest } from "@unbrained/pm-cli/sdk/testing";
import extension from "../index.ts";
import type { Questions } from "@typesafe-ai/sdk";
import { EVALUATION_VERSION, evidenceHash } from "../decision-calibration.ts";
import type { CalibrationReceipt, EvaluationTask, Reliability } from "../decision-calibration.ts";
import { admissionMetadata } from "./admission-fixtures.ts";

/** Run a plain-tracker regression with no git executable or enclosing repository discovery. */
export async function withoutGit<T>(cwd: string, run: () => Promise<T>): Promise<T> {
  const settings: Record<string, string | undefined> = { PATH: "", GIT_CEILING_DIRECTORIES: path.dirname(cwd), GIT_DIR: undefined, GIT_WORK_TREE: undefined, GIT_INDEX_FILE: undefined, GIT_COMMON_DIR: undefined, PM_PATH: undefined };
  const previous = Object.keys(settings).map(key => [key, process.env[key]] as const);
  for (const [key, value] of Object.entries(settings)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
  try { return await run(); }
  finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

/** Create an isolated real tracker through the host SDK and bind its actual client to the harness. */
export async function project() {
  const cwd = mkdtempSync(join(tmpdir(), "jev-test-"));
  const pmRoot = join(cwd, ".agents/pm");
  const pm = new PmClient({ cwd, pmRoot, noExtensions: true, author: "fixture" });
  await withoutGit(cwd, () => pm.init("synthetic", { defaults: true, agentGuidance: "skip" }));
  const harness = await createExtensionTestHarness(extension, { capabilities: ["commands", "schema", "hooks"] });
  const bound = { ...harness,
    /** Supply the real scratch client through the public host SDK factory. */
    runCommand: (options: Parameters<typeof harness.runCommand>[0]) => harness.runCommand({ ...options, sdk: createExtensionCommandSdk(pmRoot, pm, "fixture", options.command) }),
  };
  return { cwd, pmRoot, pm, harness: bound, dispose: () => rmSync(cwd, { recursive: true, force: true }) };
}

/** Start a real loopback HTTP boundary with replaceable deterministic responses. */
export async function endpoint() {
  const requests: { path: string; body: unknown; contentEncoding: string | undefined }[] = [];
  const admissionRequests: { path: string; body: unknown }[] = [];
  let admissionReply = (request: IncomingMessage, response: ServerResponse, _body: unknown): void => {
    response.end(JSON.stringify(request.url === "/api/tags" ? { models: ["tev1:4b", "chat-model", "scripted-test-model"].map(name => ({ name: name.includes(":") ? name : `${name}:latest`, digest: "a".repeat(64) })) } : admissionMetadata()));
  };
  let reply = (request: IncomingMessage, response: ServerResponse, body: unknown): void => {
    if (request.url === "/v1/models") { response.end(JSON.stringify({ models: [{ name: "tev1:4b" }] })); return; }
    if (request.url === "/api/tags") { response.end(JSON.stringify({ models: [{ name: "tev1:4b", capabilities: ["decision"] }] })); return; }
    response.end(JSON.stringify(answers((body as { questions: Questions }).questions)));
  };
  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const bytes = Buffer.concat(chunks);
    const raw = (request.headers["content-encoding"] === "zstd" ? zstdDecompressSync(bytes) : bytes).toString("utf8");
    const body: unknown = raw ? JSON.parse(raw) : null;
    if (request.headers["x-pm-jev-admission"]) {
      admissionRequests.push({ path: request.url ?? "", body });
      response.setHeader("Content-Type", "application/json");
      admissionReply(request, response, body); return;
    }
    requests.push({ path: request.url ?? "", body, contentEncoding: request.headers["content-encoding"] });
    response.setHeader("Content-Type", "application/json");
    reply(request, response, body);
  });
  await new Promise<void>(resolveListen => { server.listen(0, "127.0.0.1", resolveListen); });
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("missing server address");
  return { url: `http://127.0.0.1:${address.port}`, requests, admissionRequests, setAdmissionReply: (handler: typeof admissionReply) => { admissionReply = handler; }, setReply: (handler: typeof reply) => { reply = handler; }, close: async () => { server.closeAllConnections(); await new Promise<void>(resolveClose => { server.close(() => resolveClose()); }); } };
}


/** Empty reliability shell for a synthetic calibration record that only needs a digest identity. */
function emptyReliability(): Reliability {
  return { count: 0, accuracy: null, ece: null, nll: null, classes: [], bins: [], thresholds: [] };
}

/**
 * Persist a digest-bound calibration and change that digest after the first decision response.
 *
 * The replacement makes calibrated inference throw an expected error with no context.code.
 * A plain transport Error cannot reach that branch: it is mapped to jev_malformed_answer.
 */
export async function serveDigestReplacement(fixture: Awaited<ReturnType<typeof project>>, server: Awaited<ReturnType<typeof endpoint>>, task: EvaluationTask): Promise<void> {
  const before = "c".repeat(64);
  const reliability = emptyReliability();
  const record: CalibrationReceipt = {
    version: EVALUATION_VERSION,
    method: "temperature_scaling_nll_grid",
    task,
    model: "tev1:4b",
    model_digest: before,
    target_precision: 0.9,
    seed: "0",
    calibration_repositories: ["public/a"],
    validation_repositories: ["public/b"],
    data: [],
    observations_sha256: evidenceHash([]),
    channels: {
      marker: {
        temperature: 1,
        threshold: 0.9,
        reason: "synthetic",
        question_sha256: ["a".repeat(64)],
        calibration: { raw: reliability, calibrated: reliability },
        validation: { raw: reliability, calibrated: reliability },
        validation_at_threshold: null,
      },
    },
  };
  const sdk = createExtensionCommandSdk(fixture.pmRoot, fixture.pm, "fixture", "jev calibrate");
  await sdk.mutateWorkspaceSettings({
    operationId: randomUUID(),
    mutate: current => ({ ...current, jev: { calibrations: { [evidenceHash([task, "tev1:4b"])]: record } } }),
  });
  let inferred = false;
  server.setReply((request, response, body) => {
    if (request.url === "/api/tags") {
      response.end(JSON.stringify({ models: [{ name: "tev1:4b", digest: inferred ? "d".repeat(64) : before, capabilities: ["decision"] }] }));
      return;
    }
    inferred = true;
    response.end(JSON.stringify(answers((body as { questions: Questions }).questions)));
  });
}

/** Produce a normalized response for the actual supplied question schema. */
export function answers(questions: Questions) {
  const entries: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const [name, question] of Object.entries(questions)) {
    if (question.type === "noul") { entries[name] = { type: "noul", noul: 0.9 }; continue; }
    if (question.type === "box") throw new Error("Unsupported fixture question: box");
    const labels = question.type === "choice" ? Object.keys(question.criteria) : question.criteria.map((_, index) => String(index));
    const selected = labels.includes("Issue") ? "Issue" : labels[0];
    const probabilities = Object.fromEntries(labels.map(label => [label, label === selected ? 1 : 0]));
    entries[name] = question.type === "choice" ? { type: "choice", choice: selected, probabilities, confidence: 0.9 } : { type: "score", score: 0, probabilities, confidence: 0.9, legend: Object.fromEntries(question.criteria.map((level, index) => [String(index), level])) };
  }
  return { model: "tev1:4b", answers: entries, usage: { input_tokens: 50 as number | null, output_tokens: 4 as number | null } };
}

/** Run a scenario with scoped endpoint environment and deterministic cleanup. */
export async function scenario(run: (fixture: Awaited<ReturnType<typeof project>>, server: Awaited<ReturnType<typeof endpoint>>) => Promise<void>): Promise<void> {
  const fixture = await project();
  const server = await endpoint();
  const previous = process.env.PM_JEV_BASE_URL;
  process.env.PM_JEV_BASE_URL = server.url;
  try { await run(fixture, server); }
  finally { if (previous === undefined) delete process.env.PM_JEV_BASE_URL; else process.env.PM_JEV_BASE_URL = previous; await server.close(); fixture.dispose(); }
}

/** Route a synthetic HTTPS origin to the loopback server; this is no TLS acceptance claim. */
export function hostedFixture(server: Awaited<ReturnType<typeof endpoint>>): () => void {
  const previousUrl = process.env.PM_JEV_BASE_URL;
  const previousFetch = globalThis.fetch;
  process.env.PM_JEV_BASE_URL = "https://synthetic.example";
  globalThis.fetch = (input, init) => {
    const url = String(input).replace("https://synthetic.example", server.url);
    return previousFetch(url, init);
  };
  return () => {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.PM_JEV_BASE_URL;
    else process.env.PM_JEV_BASE_URL = previousUrl;
  };
}

/** Return a normalized triage distribution with unspecified registry labels set to zero. */
export function typeAnswers(questions: Questions, weights: Record<string, number>) {
  const question = questions.type;
  if (question.type !== "choice") throw new Error("Expected triage choice");
  const result = answers(questions);
  result.answers.type = { type: "choice", choice: Object.keys(weights)[0], confidence: 1,
    probabilities: Object.fromEntries(Object.keys(question.criteria).map(label => [label, weights[label] ?? 0])) };
  return result;
}

/** Hash every authoritative tracker artifact; the host owns disposable runtime caches and usage ledgers. */
export function trackerSnapshot(root: string, paths: Pick<typeof path, "relative" | "sep"> = path): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    const relativePath = paths.relative(root, path);
    if (!entry.isFile() || relativePath.split(paths.sep)[0] === "runtime") continue;
    entries[relativePath] = createHash("sha256").update(readFileSync(path)).digest("hex");
  }
  return entries;
}

/** Install a package with the type Plant and a read hook that leaves a file for an item, and create one plant. */
export async function garden({ cwd, pmRoot }: { cwd: string; pmRoot: string }) {
  const directory = join(pmRoot, "extensions", "garden"), marker = join(cwd, "hook-ran");
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "manifest.json"), JSON.stringify({ name: "garden", version: "1.0.0", entry: "./index.mjs", capabilities: ["schema", "hooks"] }));
  writeFileSync(join(directory, "index.mjs"), `import { writeFileSync } from "node:fs";
export default { activate(api) { api.registerItemTypes([{ name: "Plant", folder: "plants" }]); api.hooks.onRead(({ path }) => { if (path.endsWith(".toon")) writeFileSync(${JSON.stringify(marker)}, ""); }); } };\n`);
  const client = new PmClient({ pmRoot, cwd, author: "fixture" });
  const { item } = await client.create({ title: "Quasar photometry", type: "Plant", description: "Needs water", priority: "2" });
  await client.get(item.id);
  rmSync(marker); // That read ran the hook, which proves that it works.
  return { plant: item.id, marker };
}

/** Run a command as the running pm does, with a client that knows the installed packages. Call it inside their scope. */
export function runInHost(fixture: Awaited<ReturnType<typeof project>>, command: string, options: Record<string, unknown>, args: string[] = []) {
  const { pmRoot } = fixture;
  const sdk = createExtensionCommandSdk(pmRoot, PmClient.forActiveExtensionHost({ pmRoot, author: "fixture" }), "fixture", command);
  return runRegisteredCommandForTest(fixture.harness.activation.commands, { command, pmRoot, args, options, sdk, global: { quiet: true } });
}
