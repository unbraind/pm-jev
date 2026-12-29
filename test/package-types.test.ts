/** Items whose type another package registered, while pm runs with that package. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { getActiveExtensionRegistrations, PmClient, runWithActiveExtensions } from "@unbrained/pm-cli/sdk";
import type { Questions } from "@typesafe-ai/sdk";
import { guardCreate, KEEP_CURRENT_TYPE } from "../index.ts";
import type { TriageDecision } from "../index.ts";
import { answers, garden, runInHost, scenario } from "./fixtures.ts";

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
    let keep = "", weights: Record<string, number> = { Task: 1 };
    server.setReply((_request, response, body) => {
      const { questions } = body as { questions: Questions }, result = answers(questions), question = questions.type;
      assert.ok(question?.type === "choice");
      keep = String(question.criteria[KEEP_CURRENT_TYPE]);
      const probabilities = Object.fromEntries(Object.keys(question.criteria).map((label) => [label, weights[label] ?? 0]));
      result.answers.type = { type: "choice", choice: "Task", confidence: 1, probabilities };
      response.end(JSON.stringify(result));
    });
    await runWithActiveExtensions({ path: fixture.pmRoot }, async () => {
      const run = (options: Record<string, unknown>, args: string[] = []) => runInHost(fixture, "jev triage", options, args);
      const { proposals, applied } = (await run({ apply: true }, [plant])).result as TriageDecision;
      const kept = ({ type }: TriageDecision["proposals"]) => [type.value, type.kept_current, type.abstained, type.reason, type.probability];
      assert.deepEqual(kept(proposals), ["Plant", true, false, "current_type_of_another_package", 0]);
      assert.ok(Object.hasOwn(proposals.type.probabilities, proposals.type.selected_label), "the label is one of the choices");
      weights = { Task: 0.5, Issue: 0.5 };
      assert.deepEqual(kept(((await run({}, [plant])).result as TriageDecision).proposals), ["Plant", true, false, "current_type_of_another_package", 0], "a tie changes nothing about it");
      weights = { [KEEP_CURRENT_TYPE]: 0.75, Task: 0.25 };
      assert.deepEqual(kept(((await run({}, [plant])).result as TriageDecision).proposals), ["Plant", true, false, "current_type_of_another_package", 0.75]);
      assert.ok(!applied.some((field) => field.startsWith("type=")), applied.join());
      assert.match(JSON.stringify((await run({ open: true, type: "plant", limit: "5" })).result), /"selected":1,/);
      await assert.rejects(run({ open: true, type: "nonsense" }), /--type must name/);
    });
    assert.match(keep, /^Keep current type Plant: a type that another package defines\./);
    assert.equal((await new PmClient({ pmRoot: fixture.pmRoot, cwd: fixture.cwd }).get(plant)).item.type, "Plant");
  });
});
