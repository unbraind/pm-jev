/** Items whose type another package registered, while pm runs with that package. */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { createExtensionCommandSdk, getActiveExtensionRegistrations, PmClient, runWithActiveExtensions } from "@unbrained/pm-cli/sdk";
import { runRegisteredCommandForTest } from "@unbrained/pm-cli/sdk/testing";
import type { Questions } from "@typesafe-ai/sdk";
import { guardCreate, KEEP_CURRENT_TYPE } from "../index.ts";
import type { TriageDecision } from "../index.ts";
import { answers, scenario } from "./fixtures.ts";

type Fixture = Parameters<Parameters<typeof scenario>[0]>[0];

/** Install a package with the type Plant and a read hook that leaves a file for an item, and create one plant. */
async function garden({ cwd, pmRoot }: Fixture) {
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

test("the guard before a create compares with items of package types and starts no hook of the package", async () => {
  await scenario(async (fixture, server) => {
    server.setReply((_request, response) => { response.statusCode = 500; response.end("{}"); });
    const { marker } = await garden(fixture);
    const draft = { title: "Quasar photometry" };
    assert.equal((await guardCreate(fixture.pmRoot, draft)).candidate_count, 0, "outside a running pm the type is unknown");
    await runWithActiveExtensions({ path: fixture.pmRoot }, async () => {
      const before = getActiveExtensionRegistrations();
      assert.equal((await guardCreate(fixture.pmRoot, draft)).candidate_count, 1);
      assert.equal(getActiveExtensionRegistrations(), before, "the running pm keeps its packages");
    });
    assert.equal(existsSync(marker), false);
  });
});

test("triage finds items by a package type and never proposes another type for them", async () => {
  await scenario(async (fixture, server) => {
    const { plant } = await garden(fixture);
    let keep = "";
    server.setReply((_request, response, body) => {
      const { questions } = body as { questions: Questions }, result = answers(questions), question = questions.type;
      assert.ok(question?.type === "choice");
      keep = String(question.criteria[KEEP_CURRENT_TYPE]);
      const probabilities = Object.fromEntries(Object.keys(question.criteria).map((label) => [label, label === "Task" ? 1 : 0]));
      result.answers.type = { type: "choice", choice: "Task", confidence: 1, probabilities };
      response.end(JSON.stringify(result));
    });
    await runWithActiveExtensions({ path: fixture.pmRoot }, async () => {
      const sdk = createExtensionCommandSdk(fixture.pmRoot, PmClient.forActiveExtensionHost({ pmRoot: fixture.pmRoot, author: "fixture" }), "fixture", "jev triage");
      const run = (options: Record<string, unknown>, args: string[] = []) => runRegisteredCommandForTest(fixture.harness.activation.commands, { command: "jev triage", pmRoot: fixture.pmRoot, args, options, sdk, global: { quiet: true } });
      const { proposals, applied } = (await run({ apply: true }, [plant])).result as TriageDecision;
      assert.deepEqual([proposals.type.value, proposals.type.kept_current, proposals.type.reason], ["Plant", true, "current_type_of_another_package"]);
      assert.ok(!applied.some((field) => field.startsWith("type=")), applied.join());
      assert.match(JSON.stringify((await run({ open: true, type: "plant", limit: "5" })).result), /"selected":1,/);
      await assert.rejects(run({ open: true, type: "nonsense" }), /--type must name/);
    });
    assert.match(keep, /^Keep current type Plant: a type that another package defines\./);
    assert.equal((await new PmClient({ pmRoot: fixture.pmRoot, cwd: fixture.cwd }).get(plant)).item.type, "Plant");
  });
});
