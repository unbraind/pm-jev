# pm-jev

pm-jev lets a small decision model answer typed questions about [pm](https://github.com/unbraind/pm-cli) items: which type
and priority fits, whether two items are duplicates, whether a text contains private data. It proposes, and code decides:
ranking, thresholds, retries, deadlines and the history stay in pm.

The default provider is local Ollama with `tev1:4b`. Jev is TypeSafe's System One model, not a coding or text-generation
model. pm-jev uses the official [TypeSafe JavaScript SDK](https://docs.typesafe.ai/sdk/javascript). TypeSafe's RLCD training
is separate from the pm-rl evaluation work.

`pm-jev` is published on npm. The [npm package page](https://www.npmjs.com/package/pm-jev) lists the current version.

## Install and activate

You need `@unbrained/pm-cli` `>=2026.10.25` and Node.js `>=22.18.0`. Open a new terminal (Bash or Zsh, on Windows Git Bash
or WSL) in a folder outside any pm project and any Git repository, and use it for every `bash` block. The demo works as
`agent-a`, so the first line drops your own pm and model settings in this terminal only.

```bash
unset PM_PATH PM_AUTHOR PM_JEV_BASE_URL PM_JEV_MODEL TYPESAFE_API_KEY
mkdir pm-jev-demo && cd pm-jev-demo &&
  pm init demo --author agent-a --defaults --agent-guidance skip &&
  pm package install npm:pm-jev --project
```

To repeat the guide, delete the `pm-jev-demo` folder it made, open a new terminal and start again with this block. In a
project of your own, run only the last command.

`pm-jev` exports an SDK and has no standalone executable. As a dependency from npm or Bun, activate it with
`pm package install ./node_modules/pm-jev --project`. If pm is a dependency of the project too, start it with
`npx --no-install pm` or `bunx --bun --no-install pm`. Installing the npm package alone does not activate it.

## Try it without a model

The package brings recorded examples. These commands read them and call no model.

```bash
pm jev label-queue --input .agents/pm/extensions/pm-jev/examples/label-queue.json
pm jev drift --cohorts .agents/pm/extensions/pm-jev/examples/calibration-drift.json
```

`label-queue` picks the two cases that a person should label first and shows how uncertain each one is and what it costs. `drift` compares recorded
decisions with later labels and reports `status: "stable"`.

Two more examples show a refusal on purpose:

| Command | Exit | Reason |
| --- | ---: | --- |
| `pm jev validate --batch .agents/pm/extensions/pm-jev/examples/joint-decisions.json` | 1 | One item cannot be a bug and a new feature. |
| `pm jev replay --recording .agents/pm/extensions/pm-jev/examples/policy-replay.json --policy-version intake-v2 --min-probability 0.9` | 2 | One of the two recordings has a gap. |

## Connect a model

For local inference, run Ollama with a decision-capable model and the `/v1/systemone` API. The first command downloads the
default model.

```text
ollama pull tev1:4b
pm jev doctor
pm --json jev models
```

`pm jev doctor` names what is missing and sends no item to the model.

## Test a locally packed build

To verify a build from this checkout instead of the published package:

```text
npm ci
npm run build
npm pack --ignore-scripts
```

In an initialized consuming project, put the version of the new file name in place of `VERSION`:

```text
npm install ./pm-jev-VERSION.tgz "@unbrained/pm-cli@>=2026.10.25"
npx --no-install pm package install ./node_modules/pm-jev
npx --no-install pm jev doctor
```

Bun consumers can use `bun add` with that archive and compatible host,
then activate with `bunx --bun --no-install pm package install ./node_modules/pm-jev`.
Native Bun host examples use `--bun` because bare bunx may follow pm's Node shebang.

Use the host-owned `--json` global flag; pm-jev declares no competing JSON flag.
Default text/TOON decisions round probabilities, confidence and scores to three decimals.
Choices show the top three options plus the chosen option when needed, with
`omitted_options` counting hidden options; dedupe candidate details follow that selection.
Use `--full` on triage, dedupe, ask or gate for full precision and every option.
`--json` and `--output-format json` always retain full precision and every option.
Receipt comments continue to round probabilities to two decimals.
Runtime tracker paths come from the host and SDK, including custom pm storage roots.

## Commands

| Command | Result and side effects |
| --- | --- |
| `pm jev triage <id>` | One batch proposing type, priority, needs_human and sensitive; no writes. |
| `pm jev triage <id> --apply --min-confidence 0.8` | Apply qualifying type/priority changes and append a receipt comment. |
| `pm jev triage --open --type Issue --limit 20` | Stream compact proposals for a bounded open backlog; no writes. |
| `pm --json jev triage --open --apply --min-confidence 0.8 --refresh` | Emit JSON lines, apply qualifying changes, and refresh matching receipts. |
| `pm jev link <id> --limit 8` | Rank candidates and batch typed relationship proposals; no item or history writes. |
| `pm jev link <id> --apply --min-confidence 0.8` | Add qualifying new SDK edges and one receipt; hierarchy requires `--allow-parent`. |
| `pm jev link --open --limit 20` | Stream a bounded open backlog with changed/would_change/skipped/failed counts. |
| `pm --json jev guard-create --title "Fix login crash" --limit 3` | Return a compact pre-create verdict. Duplicate and abstention both exit 1. |
| `pm jev dedupe --title "Fix login crash" --body "Details" --limit 8` | Rank all tracker items in code, then choose a candidate id or `none`. |
| `pm jev dedupe --status open --type Issue --limit-pairs 20` | Verify bounded existing pairs with the calibrated `same_work` policy; unsure pairs abstain; no writes. |
| `pm jev dedupe --apply --min-confidence 0.95` | Add calibrated duplicate links and receipts; proposals never close items. |
| `pm jev ask <id> --questions questions.json` | Validate and answer caller-defined choice, score and noul questions. |
| `pm jev explain <id> --questions questions.json --fields tags,title --max-calls 3` | Compare typed proposals after explicit field removals; opaque evidence receipts, bounded calls, no writes. |
| `pm jev gate --noul "The text contains credentials or private data." --text "Synthetic text" --threshold 0.5 --expect false` | Exit 0 when the proposition does not hold; exit 1 when credentials/private data are detected. |
| `pm jev gate --noul "Does this item need human input?" --item <id>` | Evaluate the minimal item projection instead of text. |
| `pm jev models` | List decision models and the discovery source. |
| `pm jev doctor` | Diagnose configuration, privacy opt-in, reachability and model availability without sending item state. |

Gate output uses `holds` for `probability >= threshold` (equality counts as true),
`expected` for `--expect true|false` (default `true`), and `ok` for `holds === expected`.
The comparison uses full precision before display rounding; exit status is `ok ? 0 : 1`.
The former `passed` field has been removed. Operational errors remain errors.

| `holds` | `expected` | `ok` | Exit |
| --- | --- | --- | --- |
| true | true (default) | true | 0 |
| false | true (default) | false | 1 |
| true | false (secret/private-data gate) | false | 1 |
| false | false (secret/private-data gate) | true | 0 |

Triage projects title, description, distinct body and nonempty tags. It omits
current type/priority/status from model input and avoids repeating description as body.
Ask retains title, type, description, body, tags and status. Text
fields and free gate text are bounded to 4,000 characters; tags to 32 entries of
128 characters. Comments, history,
authors, linked files and paths from tracker metadata are excluded. A path or secret
written inside title/body still belongs to that content: the `sensitive` answer is
a proposal, not a sanitizer or an authorization rule.

Triage reads the project's actual configured item types through the pm SDK. Each
candidate has a one-line registry description; built-ins fall back to canonical
semantics and undescribed custom types retain their name and registry folder metadata.
An explicit keep-current candidate includes the current type and its definition in
the question, while routing fields remain excluded from the evidence state.
A new type needs at least 0.8 top-label probability even if the apply flag is lower.
Close top-two labels abstain before this keep-current rule: the proposal value is
null with `abstained: true` and an explicit reason. The measured margin cutoff and
its held-out trade-off are documented in [type calibration](docs/threshold-calibration.md).
Default TOON retains compact probabilities and the policy outcome; `--full` and
JSON include every probability and the definitions used. The priority rubric is index-aligned with pm:
0 critical, 1 high, 2 medium, 3 low, 4 minimal. The highest-probability priority level
wins, with ties going to the lowest index. Probability is distinct from the model's
reported confidence. `--apply` compares each proposed field's probability to the
threshold, updates only qualifying changed type/priority fields through the SDK,
and records resolved model, catalog version, rounded probabilities and applied fields.
A receipt is also appended when no field qualifies. Qualifying fields and the receipt
are submitted together in one SDK update, preserving the host mutation and history contract.
Inference source is re-read before returning proposals; an item-lock mutation guard
also refuses stale writes. Batch receipts hash full title/description/body/tags/status,
including text beyond truncation, while excluding inferred type/priority and annotations.
The hash therefore remains valid after applied routing writes. A matching current-catalog
receipt skips inference unless `--refresh`; dry runs never append receipts.

Backlog selection uses the host's role-derived open lifecycle bucket, type normalization,
ordering and strict reads. `--limit` defaults to 20 and accepts integers from 1 to 1000.
One total deadline covers the invocation, with a shared abort signal across requests
and retries. One client and question catalog are reused; Ollama model residency is
kept warm through `keep_alive`. Each selected item produces one compact TOON table row
or one JSON line, followed by changed/would_change/skipped/failed counts. Counts are
items, not fields; unchanged or low-probability proposals are skipped. Stale inference
is skipped without a receipt; operational failures count as failed and exit 1.
`--type`, `--limit`, `--refresh` require `--open`; an id and `--open` are incompatible,
and `--full` is single-item only. See [batch contracts and limits](docs/batch-triage.md).

Dedupe uses a complete, fail-closed SDK read, deterministic title similarity, stable
id tie-breaking and a bounded candidate list. Run it before `pm create`. Both duplicate
and no-duplicate decisions exit 0; operational failures remain errors so agents do not
interpret an unavailable model as permission to create a duplicate. With no candidates,
code returns `none` without inference (zero usage and the configured model name).

Link resolves supported canonical dependency kinds through the host SDK, adds `none`,
and reuses dedupe ranking plus the type-calibration margin abstention rule.
Existing edges, including inverse and symmetric representations, never become
proposals. Single-item `--limit` bounds candidates (default 8, maximum 50); with
`--open` it bounds source items and each source ranks up to 8 candidates.
The bounded projection follows triage privacy rules. A request above 64 KiB fails
before transfer; reduce the candidate limit. Dry-run preserves authoritative tracker
files; host SDK reads can populate disposable runtime caches and context-usage records.
See [relationship proposals](docs/link-proposals.md) for the contract and local acceptance.

A questions file is a nonempty JSON object following the SDK `Questions` contract:

```json
{
  "route": {
    "type": "choice",
    "instructions": "Is this broken behavior or a new capability?",
    "criteria": { "bug": "Existing behavior is broken", "feature": "New capability" }
  },
  "impact": {
    "type": "score",
    "instructions": "How severe is the impact?",
    "criteria": ["minor", "major", "critical"]
  },
  "blocked": { "type": "noul", "instructions": "Are users unable to proceed?" }
}
```

Instructions and criterion descriptions may be text, JSON objects/arrays, or null;
instructions may be omitted. Choice needs 1–255 labels; score needs at least two levels. Noul optionally accepts
`criteria.true` and `criteria.false`; absent/null noul criteria are omitted on the wire
because Ollama rejects explicit `criteria: null`. Every response is checked for known
question names, answer types, exact option keys, finite probabilities, normalized
distributions (2% rounding tolerance), score range, matching legend, model and usage.
Malformed output is rejected before any item update.

## Guard a proposed create

Call `guardCreate` with the target tracker's storage root and draft title before
filing an item. In the extension, `pm jev guard-create` uses the host's tracker
root. Both entry points use the configured Ollama endpoint, privacy checks,
tokenizer admission and typed duplicate-choice catalog.

```ts
import { guardCreate } from "pm-jev";

const receipt = await guardCreate(".agents/pm", {
  title: "Count choice options from the JSON request representation",
  limit: 3,
});
switch (receipt.decision) {
  case "duplicate": console.log("Review existing item", receipt.duplicate_of); break;
  case "abstain": console.log("Hold the create for review", receipt.reason); break;
  case "no_match": console.log("Continue the create workflow", receipt.reason); break;
}
```

| Decision | What the caller learned | CLI exit |
| --- | --- | --- |
| `duplicate` | A candidate cleared the threshold. Inspect its ID and reuse it if appropriate. | 1 |
| `no_match` | No positive title matches were retrieved, or the model chose `none` above threshold across every retrieved candidate. | 0 |
| `abstain` | The score missed the threshold, the model chose `none` on a truncated list, or inference was unavailable. Hold the draft. | 1 |

The optional `body` supplies model context. Title similarity drives retrieval
across all statuses, including closed items. The host must certify a complete
tracker read. `limit` accepts integers from 1 to 32 and defaults to 8.
`candidate_count` is the shortlist size. `has_more` records whether another
positive title match fell outside the limit. A differently worded duplicate
can escape retrieval. The receipt describes one snapshot. A concurrent create
can introduce a match after screening.

The inclusive probability floor is the greater of 0.8 and `jev.min_confidence`.
A compatible saved duplicate calibration can tighten it or disable a decision.
`score_kind` distinguishes raw model scores from calibrated scores. An empty
shortlist uses zero inference tokens. An unavailable endpoint, missing model or
failed decision validation returns `abstain / decision_unavailable` with null
probability and usage. Invalid input, privacy configuration and incomplete
tracker reads raise errors. The guard is read-only.

### Measured on the public pm-jev tracker

On the 63-item snapshot at `195fe22`, local `tev1:4b` (digest prefix
`7954dce22bc6`) returned the following SDK receipts at `limit: 3`.

| Proposed title | Outcome | Shortlist / more | Raw score | Model input tokens | Wall time |
| --- | --- | --- | ---: | ---: | ---: |
| Count choice options from the JSON request representation | `duplicate` → `pm-jev-undefined-choice-admission` | 3 / yes | 0.971799 | 519 | 43.376 s |
| Add quasar photometry to the CLI | `abstain / candidate_limit` | 3 / yes | 0.995133 for `none` | 531 | 8.979 s |
| Quasar photometry | `no_match / no_title_candidates` | 0 / no | — | 0 | 0.343 s |

For the first draft, the detailed `jev dedupe --title` JSON result occupied
1,009 bytes and 430 tokens. The guard SDK receipt occupied 308 bytes and 134
tokens, saving **296 caller-context tokens** on that example. Counts use
minified JSON and the same Tev1 tokenizer without special tokens. Ollama
reported zero output tokens on the two scored calls. Accuracy requires a separate
labeled evaluation.

## Existing-item duplicate scans

Without `--title`, `pm jev dedupe` reads complete metadata and bodies through the
SDK's certified `listAllComplete({includeBody:true})` contract. This preserves full
read semantics even on hosts where `list --all` returns brief rows. `--status open`
(the default) selects nonterminal states; `--status all` includes terminal items.
`--type` is case-insensitive. Pre-create `--title` screening remains available and
rejects scan-only flags.

Candidate generation uses Unicode-normalized title, description and body character
trigrams, plus a structural channel of normalized tags and linked file/doc paths.
Each channel uses Dice overlap; the stronger score ranks the pair, so shared tags
or files can retrieve pairs with dissimilar text. Retrieval uses two inverted indexes,
bounded exact semantic/title groups and eight neighbors per item.
In large trackers it removes trigrams, tags and paths occurring in more than max(64, 2% of items)
documents before scoring. These corpus-frequency stopgrams keep common boilerplate from
dominating work; a normalized-text fallback preserves identical semantic
groups, including punctuation variants, even when all their trigrams are common.
Exact normalized titles also supply bounded neighbors per item independently
of full-text and structural matches, so common short titles survive stopgram removal
even when descriptions and bodies differ.
The global score order is stable; `--limit-pairs` defaults to
20 and accepts 1–200. Start with `--limit-pairs 1` on a slow or busy local host:
the invocation shares one `jev.total_deadline_ms` budget, including model loading,
and `jev.timeout_ms` limits each attempt. Larger batches may need larger explicit
budgets. No lexical issue-code heuristic promotes UTF-8 to a near-exact
match. A title-only trigram channel also preserves short matching titles when long bodies differ.
Tags and linked files contribute to candidate retrieval and the lexical decision:
`duplicateSimilarity` weights title overlap at 0.65, description/body overlap at
0.30 and tags/files overlap at 0.05. Tags and linked files are excluded from model
input, which is limited to each title's first 320 characters and 1600
characters of distinct description/body; closure labels, ids and annotations are
excluded. This truncation can hide useful evidence and is recorded as a limitation.

Precision-first scans ask the typed `same_work` noul question through
the existing client, validation, retries and deadlines. The historical two-question
catalog remains available for replay. Calls run sequentially under one
invocation deadline. Output rows contain
`{a,b,probability,decision,reason}`, newer item first, with creation-time ties broken
by id. A positive model score alone cannot authorize a link: both calibrated
channels must qualify, otherwise the tool returns an unsure abstention.
Pairs below the lexical cutoff skip inference and return `probability: 0` with
`reason: unsure_below_lexical_cutoff`. This zero marks an unscored pair, not a
measured probability; pairs at or above the lexical cutoff still ask the model.
Pair scans now use the precision-first, train-fitted combined policy described in
[duplicate quality](docs/duplicate-quality.md). The historical two-question F1
operating points below remain replayable evidence. New duplicate proposals require
both the semantic score and model confidence to clear the frozen combined cutoffs.
The default uses the fitted raw cutoff directly; explicitly configured confidence
can tighten it. Other models have no measured duplicate policy and return an explicit unsure
abstention without inference (`probability: 0`, `reason: unsure_uncalibrated_model`); null cutoffs skip inference too. A higher requested/configured min-confidence
can only tighten the model cutoff. Null cutoffs disable proposals. Measured local
models must match their recorded digest before and after inference; both reads
share the invocation deadline.

`--apply` writes qualifying duplicate links through the SDK, using a `related` edge
and a directed canonical-id receipt: the pinned SDK has no `duplicate-of` mutation
kind. Proposals are links-only; `--close` fails with actionable guidance before
inference or mutation. The related-work question no longer participates in duplicate scans.
An operational inference failure occurs before any write. Both items are re-read
before apply, and the source receipt is checked under the item lock. A canonical
item and a modified source are protected against duplicate chains within a batch.
Stale evidence is returned as `skipped_stale_evidence`; earlier links remain and
later pairs continue. There is no cross-item transaction: the canonical target is
rechecked but is not locked together with the source. Repeated invocations may
append another receipt.

### Historical duplicate-label measurement (2026-10-19)

[The dual-question receipt](calibration/dedupe-report-v2.json) records the two-question
catalog hash, public source commits/archive hashes, complete SDK corpus hashes,
ordered pair identities, raw probabilities, retrieval misses, timings and metric
replay data. [The historical receipt](calibration/dedupe-report-v1.json) used only
`same_work`; its thresholds and metrics do not apply to the current catalog.

Sources are verified public before reading committed tracker snapshots into scratch.
The SDK certifies complete metadata/body reads with extensions disabled. Source
trackers remain read-only. Duplicate positives are explicit resolvable terminal
closures; related positives are existing dependency edges outside resolved duplicate
groups. Labels and relationship metadata never enter model input. Controls are the
highest-scoring candidate pairs outside recorded positive groups/edges; identical
semantic projections are excluded.

Duplicate groups are assigned to dev or held out by SHA-256 of seed
`dedupe-20261019`, repository and resolved canonical id, with no item crossing splits.
Related labels use seed `dedupe-related` and whole-repository splits. These are
separate task-specific splits: items and repositories may recur across the two sets,
so they are not a joint repository-disjoint evaluation. Both sets
retain two controls per positive. Retrieval is measured before the global scan cap;
unretrieved positives remain false negatives. Smaller invocation caps can miss more.

Operating points maximize dev F1 over observed cutoffs, retaining the 0.8 model
floor and requiring at least three positive predictions including one true positive.
Related threshold selection uses the frozen duplicate cutoff because duplicate
verdicts take precedence. Held-out probabilities never select thresholds. This
fits operating points, not probability calibration or a precision guarantee.

The receipt covers **30 public repositories and 5,404 items**. Duplicate folds have
81 dev pairs (27 positives) and 24 held-out pairs (8 positives); related folds each
have 45 pairs (15 positives). Duplicate retrieval misses are 7 dev / 3 held out;
related misses are 12 dev / 8 held out. They remain in recall denominators.

| Arm / target | Held-out n (positive) | Cutoff | Precision, 95% Wilson CI | Recall, 95% Wilson CI | F1 |
| --- | --- | --- | --- | --- | --- |
| Candidate score / duplicate | 24 (8) | 0 | 23.8% [10.6, 45.1] | 62.5% [30.6, 86.3] | 34.5% |
| tev1:4b / duplicate | 24 (8) | 0.8503 | 50.0% [18.8, 81.2] | 37.5% [13.7, 69.4] | 42.9% |
| tev1:4b / related edge proxy | 45 (15) | 0.8628 | 0% [0, 49.0] | 0% [0, 20.4] | 0% |

The `lexical` receipt arm uses the combined candidate score without inference.
Full-precision model cutoffs are 0.8503113731400108 and 0.8628309325787965.
Duplicate counts are TP=3, FP=3, FN=5. Related edge-proxy counts are TP=0, FP=4,
FN=15: the current pipeline has no successful held-out related-edge detections.
These operating points carry no unattended-use qualification.

The successful sequential arm retained **195 scored requests**, with mean latency
44.1 s and arm wall time 143.4 minutes under shared local load. Its final invocation
(including label construction/scoring) took 144.0 minutes. Earlier source collection
and three timed-out preflight attempts are excluded from that wall measurement and
recorded separately: 198 attempted decision requests overall, plus one request to load the
model and one probe using an invalid route. No automatic retries were used; model digests
matched before and after the successful arm. The versioned v1 receipt is unchanged.

Wilson intervals describe precision and recall. Pairs share items and are correlated;
these intervals do not establish independent population guarantees. Controls are
closed-world non-edges, not independently adjudicated negatives. Unrecorded links
can inflate false positives. Dependency edges provide a proxy for relatedness rather
than exhaustive semantic labels. Small splits, source concentration, shared templates,
bounded evidence and one local run limit transfer. These results do not justify
unattended deduplication. Preview proposals and inspect their evidence before apply.

Reproduce from a source checkout with local Ollama `tev1:4b`. Use disposable public
fleet clones at the source commits listed in the receipt:

```text
nice -n 15 node test/dedupe-calibration.acceptance.ts \
  <fleet-directory> <empty-scratch-directory> calibration/dedupe-report-v2.json
```

The opt-in benchmark is one-shot. Failed runs require a new empty scratch directory;
non-empty scratch directories are refused before source collection or inference.
Observation checkpoints and `report-progress.json` are evidence only and are not
loaded on restart. Preserve a failed run's scratch directory for inspection and
start again with a new empty scratch directory.

The helper uses a six-minute attempt timeout and ten-minute per-pair deadline with
no automatic retries. It verifies public origins/visibility and committed snapshots,
keeps tracker text in scratch, makes sequential local requests, verifies model digests before and
after each arm, and persists each pair id with its raw probabilities immediately.
Only hashes, public item identities and measurements enter the published receipt.
`fitPairThreshold` fits dev observations; `pairMetrics` replays the held-out scores.
Receipt regressions reject cross-split observation swaps even when aggregate metrics
would stay unchanged.

```text
node --test test/dedupe-evaluation.test.ts
```

Historical PR #36 delivery checks: `npm run release:check` and `bun run release:check` both passed
270/270 tests with disposable HOME and global/system Git configuration disabled.
Statements and lines (5260/5260), functions (216/216), and all measured branches
are 100% across 22 runtime/script files; duplication is zero at unchanged thresholds.
The pm-linked release selection passes 2/2 commands; the focused suite passes 37/37. Seven isolated behavioral reverts fail their regressions for structural retrieval,
related verdicts, related link writes, duplicate groups, write precedence, metric
target selection and fitting the related channel. Restored sources pass. No-git scan/apply runs in a real temporary
tracker with an empty executable PATH and a Git ceiling. Pair confidence flags
must be between 0.5 and 1; configured values below 0.5 are clamped while retaining
the model's operating-point floor.

The benchmark refusal regression passes with the guard present and fails when only
that guard is removed; it verifies existing scratch evidence and reports are preserved.

## How good are the decisions?

`pm jev eval` measures local decisions against the labels in committed public
fleet trackers. `pm jev calibrate` fits one temperature per task/model/question
channel on calibration repositories, then validates on different repositories.
Triage hides both the stored type and priority, including the keep-current hint;
only title, description and distinct body text enter inference. Types use the
tracker's actual definitions. Link labels come from SDK-canonical dependency
edges and their inverse directions, plus deterministic sampled non-edges.
Unrecorded relationships are **closed-world controls**, so their labels can be
incomplete. Multi-kind pairs are excluded from this categorical benchmark.
Dedupe uses explicit `duplicate_of`, type-option links or duplicate closure
resolutions with a target; missing-target controls remove that known duplicate
group. Retrieval failures are counted and prevent dedupe qualification.

The evaluator verifies public visibility with `gh repo view`, archives the exact
commit, and performs certified complete SDK reads in disposable snapshots.
Original trackers are never written. Receipts contain public repository names,
commit and tracker digests, example/question hashes and validated distributions;
they omit tracker text and local paths. Private repositories are skipped. Sources
must be `unbraind/pm-*` clones in a directory named `fleet`; the host CLI and
companion trackers are refused. Hosted data and external model endpoints are
outside this command's boundary.

For a private or plain local tracker, explicitly opt in:

```text
pm jev eval --task triage --local-unverified --from .agents/pm --sample 10
pm jev calibrate --task triage --local-unverified \
  --from project-a/.agents/pm --from project-b/.agents/pm --sample 20
```

This path reads the selected directories directly through the SDK, including
uncommitted changes, without invoking git or gh. Every report, observation and
calibration receipt is marked `provenance: "local-unverified"`; source identities
are opaque and no commit verification is claimed. Local calibration returns its
receipt without saving it to committable project settings. Keep these outputs
private. They cannot enter the public corpus, published calibration artifacts or
committed fixtures. Public calibration input, artifact generation, release checks
and package packing reject marked evidence, including nested receipts. The default
public-source requirements above remain unchanged; no automatic fallback occurs.

When GitHub inspection fails, the error names the repository and failure kind,
gives the corresponding recovery step below, and includes only gh's first stderr
line with credentials, URLs and local identities redacted.

| Failure | Recovery |
| --- | --- |
| gh missing (`ENOENT`) | Install GitHub CLI and add `gh` to PATH. |
| Permission/launch failure (`EACCES`/`EPERM`) | Check executable permissions and retry. |
| Not authenticated | Run `gh auth login`, or replace an invalid `GH_TOKEN`/`GITHUB_TOKEN`. |
| Repository not found/private | Check its name and public visibility; private sources require the local opt-in. |
| Rate-limited | Check `gh api rate_limit` and wait for reset. |
| Network | Restore DNS, proxy, TLS and firewall access to `api.github.com`. |

Git, tar and gh diagnostics distinguish missing tools from launch failures. A
command that exits unsuccessfully reports its command, exit status and redacted
first stderr line (or `(empty)`). Empty git repositories, missing remotes and
invalid archives therefore report the command failure. Exit 127 or stderr saying
“not found” alone does not establish that a tool is missing. Launch errors without
an error code use a generic start-failure detail.

Inspection timeouts (`ETIMEDOUT`), output overflows (`ENOBUFS`) and signal kills
report runtime failures with the relevant limit or termination signal. Inspection
is bounded to 60 seconds and 64 MiB of output per command.

Public-source diagnostics also name `--local-unverified --from <tracker>` for private
local evaluation. This is an explicit change of provenance, not a way to qualify
a source for the public corpus.
An empty local evaluation reports the lack of eligible ground truth without
recommending the local flag that is already enabled; neither mode calls the model.

### Without git

Exact decision admission, doctor, model discovery, triage, link, dedupe, ask, gate, explanations, cost-policy selection, offline policy replay, joint constraint validation, human labeling queues and calibration drift checks work in plain trackers.
Evaluation and calibration work there with `--local-unverified` and explicit local
source directories; they require neither git nor GitHub. Default public-corpus
sources still require git, GitHub CLI authentication, verified public visibility
and a committed snapshot. The destination tracker itself need not be a git repo.
Private interruption receipts and local model replay also work with Git absent from `PATH`.

### Counterfactual decision explanations

Measure sensitivity with the same typed questions used by `jev ask`:

```text
pm jev explain my-item-1a2b --questions examples/explanation-questions.json \
  --fields tags,title,description --max-calls 4 --json
```

The baseline and each explicit field removal consume one request; the hard limit
includes failures and disables retries. Compact TOON/JSON reports changed typed
outcomes, probability movement, opaque per-run evidence digests, call counts,
uncertainty and every omitted comparison. Partial receipts retain completed work.
This measures single-sample sensitivity; model noise and field interactions remain
unmeasured. No items or receipts are written. Existing typed proposals/exemplars
remain the model interface and pm-context retains evidence packing.

SDK consumers can import `explainDecision`, `CounterfactualOptions`,
`CounterfactualReceipt` and `CounterfactualRefusal`. See the
[SDK example, bounds, refusal remedies and receipt contract](docs/counterfactual-explanations.md)
and [packaged question example](examples/explanation-questions.json).

### Cost-sensitive abstention policies

Agents can declare the relative cost of false duplicates, wrong types and missed
candidates, then select a measured proposal filter from fixed labelled scores:

```text
pm jev policy --observations examples/cost-policy.json \
  --false-duplicate-cost 20 --wrong-type-cost 10 --missed-candidate-cost 1 --json
```

The compact TOON/JSON receipt includes reproducible selection/held-out cost and
coverage curves, the chosen threshold and content-free evidence hashes. `--full`
adds every operating point's counts. No retraining, label changes or tracker
writes occur. Policies only veto proposals; every existing mutation check remains
mandatory. Typed SDK contracts, refusals with remedies, split requirements and an
integration example are in [caller-cost abstention](docs/cost-sensitive-abstention.md).
The command works without git or a model provider.

### Public calibration workflow

Use at least two repositories with relevant ground truth. Run from the project
that should receive the calibration; every `--from` is a read-only source:

```text
nice -n 15 pm jev eval --task triage \
  --from fleet/pm-alpha/.agents/pm --from fleet/pm-beta/.agents/pm \
  --model tev1:4b --sample 40 --seed 20261018 --retrieval lexical --json
nice -n 15 pm jev calibrate --task link \
  --from fleet/pm-alpha/.agents/pm --from fleet/pm-beta/.agents/pm \
  --model tev1:4b --sample 100 --seed 20261018 --target-precision 0.9
```

### Same-tracker exemplars

`--retrieval lexical|embedding` turns on retrieval-augmented evaluation for
triage and link tasks: for every sampled target the evaluator retrieves k
labelled exemplars (`--exemplars`, default 4, maximum 8) from the target's own
tracker, composes each exemplar's title/body excerpt plus its label into typed
prompt context under a token budget (`--exemplar-tokens`, default 1200, a
four-characters-per-token estimate including JSON array overhead), and asks the same validated
questions with and without that context. The effective budget is clamped to
the prompt headroom left by the base request, because the local System One
endpoint refuses prompts above 2050 tokens and never truncates input; targets
whose base request leaves no headroom reuse the plain-model answer and are
counted. Headroom uses the larger of the base request estimate and observed
plain-request input usage, with a tokenizer safety reserve. Malformed responses
are still rejected before anything is measured. Exemplars never include the target item,
any item created after it, or any item in the current evaluation sample, and
they come only from the target's own repository, so calibration and validation
repositories never share context. Lexical ranking is deterministic in-process
BM25 over title and body with stable item-id tie-breaks. `--retrieval embedding`
uses the local `qwen3-embedding:0.6b` model when it is installed (one batched
request per repository). A missing model falls back to lexical retrieval. A failed
or malformed embedding batch interrupts evaluation and persists one attempted,
zero completed inference calls for that batch; it never starts decision inference
or hides the provider failure behind the remaining call budget. Embedding timeouts
retain the `timeout` interruption reason.

An exemplar run reports four arms for every channel: the majority class of the
target's eligible same-tracker pool, a kNN vote over the retrieved exemplars
(no model), the model without exemplars (exactly the legacy prompt), and the
model with exemplars. kNN uses uniform vote shares; equal shares follow question
schema order, with integer-like labels (including priorities) ordered numerically
ascending. All four carry accuracy, per-class precision/recall,
ten-bin ECE and the decile coverage/precision curve. Retrieval coverage,
reused baseline calls (targets with an empty eligible pool or whose first ranked
exemplar cannot fit the clamped budget get the plain-model answer for the exemplar
arm) and mean retrieved count are reported, and every
exemplar observation records retrieved ids/digests, the ids/digests that actually
fit the prompt, the effective budget, and a hash of the exact truncated context.
Receipts contain no exemplar text. Baseline accuracy and reliability use the
answered population; `abstained` exposes targets without eligible evidence.
Exemplars apply to `pm jev eval` and `pm jev calibrate`
only; the production triage/link/dedupe commands are unchanged.

The exemplar setting is part of the calibrated channel identity: `pm jev
calibrate --retrieval …` persists its receipt under a task/model/exemplar
settings key, so an exemplar-fit receipt never authorizes exemplar-free
production decisions, legacy receipts keep their historical task/model keys,
and both can coexist. Autonomous action still requires the unchanged one-sided
95% precision lower bound at the target; nothing about exemplars loosens it.

Repeat `--from` or supply additional tracker roots after its first value. Output
is TOON by default and full-precision JSON with `--json`. Sampling is seeded,
without replacement and balanced across repositories; changing the data commit
changes its identity. Evaluation defaults to 40 sampled examples and calibration
to 100; the hard cap is 150 examples per invocation. Exemplar runs can make two
requests per example (plain and augmented); requests are serial and evaluator
retries are disabled. Keep a shared
budget across invocations. Reports include accuracy, per-class precision/recall,
ten equal-width reliability bins, expected calibration error (ECE), NLL,
coverage/precision at decile thresholds, actual request latency and token totals.
A batched triage request yields two labelled observations; tokens are counted
once per request in the report totals.

Temperature scaling applies `softmax(log(p) / T)` with zero mass preserved,
minimizing calibration NLL on a fixed log-spaced grid from 0.05 to 20. It preserves
the winning label. This small-data choice follows
[Guo et al.](https://proceedings.mlr.press/v70/guo17a.html); isotonic fitting would
add flexibility without enough independent evidence here. A seed partitions
whole repositories, never individual items. Reproduce an older receipt with source
clones checked out at its recorded commits. The lowest candidate threshold whose
**one-sided 95% Wilson precision lower bound** reaches the target is frozen on
calibration data, then must pass that bound on held-out data. Confident `none`
answers cannot establish proposal precision. Sparse evidence leaves the threshold
`null`; no lower target is substituted. These bounds describe this benchmark,
not a guarantee for future projects or correlated items.

Calibration receipts are saved to `jev.calibrations` through the SDK's audited
settings section API, preserving other settings. If another writer changes the
`jev` section during calibration, the save is refused. Review the current
settings and rerun calibration (with a new `--receipt` file if you supplied
one). Missing settings or a missing `jev` section use defaults. Malformed
`settings.json` or a non-object `jev` section must be repaired before retrying.
Receipts are keyed by task and exact model tag. They pin the installed model
digest and compatible question definitions. Matching triage/link/dedupe
decisions show calibrated probabilities, thresholds and a
receipt hash, alongside raw probability evidence. Unqualified channels authorize
no calibrated changes; a CLI threshold cannot bypass that refusal. An explicit
`--min-confidence` can raise a qualified threshold, but cannot lower it. Changed model
digests or question definitions use the legacy policy. With no matching receipt,
the existing 0.8 default, keep-current rule and margin abstention remain in force.
Calibrated triage removes the keep-current hint, retains margin abstention and
uses each channel's fitted threshold. Calibrated links evaluate one source/target
pair at a time to match the benchmark context; legacy links retain batching.
Calibrated backlog triage revisits receipts so a previous policy cannot hide a
new decision. Calibration never enables `--apply` by itself.

Measured 2026-10-18 on six verified public repositories (`pm-jev`, `pm-csv`,
`pm-graph`, `pm-vcs`, `pm-presets`, `pm-starter`). The machine-readable receipt
is [calibration/public-report-v1.json](calibration/public-report-v1.json).

| Task / model | Held-out n | Accuracy (raw = calibrated) | Raw ECE | Calibrated ECE | Raw 0.8 → calibrated gate |
|---|---:|---:|---:|---:|---:|
| Triage type / tev1:4b | 30 | 40.0% | 0.191 | 0.215 | 3 → 0 |
| Triage priority / tev1:4b | 30 | 53.3% | 0.133 | 0.118 | 0 → 0 |
| Link kind / tev1:4b | 21 | 47.6% | 0.096 | 0.151 | 0 → 0 |
| Triage type / tev1:0.8b | 21 | 4.8% | 0.519 | 0.093 | 0 → 0 |
| Triage priority / tev1:0.8b | 21 | 33.3% | 0.380 | 0.112 | 5 → 0 |

No channel qualifies at target precision 0.9: every saved threshold is null, so
zero proposals are authorized by calibration. These models are not good enough
for automated application under this policy on the measured workload. Type and
link calibration worsen held-out ECE; the smaller model's improved ECE comes from
reducing confidence, not improving its very low accuracy. Link and small-model
folds contain 19 calibration and 21 validation decisions, too few to establish
the requested uncertainty bound even with perfect accepted predictions. Their
reliability numbers are exploratory. The 4b triage folds contain 30 items each.

Gate counts are held-out confidence decisions before current-value, existing-edge,
hierarchy and margin guards; they compare the same benchmark prompt at raw 0.8
with the qualified calibrated policy. Source trackers were never modified.
Across all observed cases, raw 0.8 counts are retained separately in the receipt.
On the identical 40 triage examples, raw type accuracy is 50.0% for 4b versus
12.5% for 0.8b; raw priority accuracy is 60.0% versus 30.0%.

| Run | Successful requests | Mean request latency | Input / output tokens |
|---|---:|---:|---:|
| triage / tev1:4b | 60 | 15.34 s | 67758 / 180 |
| link / tev1:4b | 40 | 8.96 s | 23247 / 40 |
| triage / tev1:0.8b | 40 | 44.82 s | 45530 / 120 |

The niced serial run made 140 successful requests and one timed-out model-load
attempt: **141 of the 150-call budget**. The failed attempt was counted from the
service access log before restarting its cohort. Latency reflects runtime
placement and shared workload, not a general model speed ranking. The receipt
records all source commits, data/model digests, full distributions and class
metrics. No known duplicate targets were present in these six live source
trackers; dedupe ground-truth and calibration paths are covered by the committed
synthetic fixture. Partial failure receipts remain tracked in pm-jev-w1zj.


### Four-arm retrieval comparison (2026-10-19)

Fresh local Ollama runs on the same six historical source commits and the exact
first 40 seeded examples per task (seed 20261018), verified by archive digests
and example hashes. Retrieval used the fixed defaults k=4 and a requested
1200-token estimate budget; neither was tuned on evaluation outcomes. The
legacy table above uses held-out subsets; this comparison uses all 40 targets.
Full-precision distributions, per-class precision/recall, ECE bins, coverage
curves, model/data digests and calibration receipts are in
[calibration/exemplar-report-v1.json](calibration/exemplar-report-v1.json).

| Task | Arm | Answered | Accuracy (correct / answered) | ECE | Empirical coverage@90% |
|---|---|---:|---:|---:|---:|
| Triage type | Majority class | 40/40 | 35.0% (14/40) | 0.650000 | 0.0% |
| Triage type | kNN vote | 40/40 | 45.0% (18/40) | 0.164583 | 0.0% |
| Triage type | Model without exemplars | 40/40 | 50.0% (20/40) | 0.128936 | 5.0% |
| Triage type | Model with exemplars | 40/40 | 47.5% (19/40) | 0.253181 | 0.0% |
| Triage priority | Majority class | 40/40 | 57.5% (23/40) | 0.425000 | 0.0% |
| Triage priority | kNN vote | 40/40 | 55.0% (22/40) | 0.162500 | 0.0% |
| Triage priority | Model without exemplars | 40/40 | 60.0% (24/40) | 0.125581 | 10.0% |
| Triage priority | Model with exemplars | 40/40 | 42.5% (17/40) | 0.249607 | 5.0% |
| Link kind | Majority class | 34/40 | 35.3% (12/34) | 0.647059 | 0.0% |
| Link kind | kNN vote | 34/40 | 29.4% (10/34) | 0.588235 | 0.0% |
| Link kind | Model without exemplars | 40/40 | 40.0% (16/40) | 0.109593 | 10.0% |
| Link kind | Model with exemplars | 40/40 | 32.5% (13/40) | 0.154636 | 5.0% |

Exemplars **did not help**: all three accuracies fell and all three ECEs worsened.
kNN alone beats the exemplar model on priority (55.0% versus 42.5%), although
the plain model is stronger still (60.0%). The link baselines abstain on six
targets without eligible context; their accuracy and ECE are conditional on the
34 answered targets. Empirical coverage@90% is the greatest coverage over all
40 targets at the reported fixed decile thresholds with observed precision at
least 0.9. It is descriptive, and does not establish autonomous qualification.

Every fitted model channel remains unqualified: all six plain/exemplar
thresholds are null under the unchanged one-sided 95% precision lower bound of
0.9. These 40-example repository splits have 19 calibration and 21 validation
decisions per channel; even perfect folds this small cannot establish that
bound. The comparison is exploratory and enables no autonomous actions.

The complete cohorts made **153 successful model requests** (79 triage and 74
link), with seven validated plain answers reused when no budgeted exemplar
context was available. Triage clamped all 40 requested budgets; link clamped
35. The receipt distinguishes retrieved exemplars from the units actually sent.
The same link example that previously failed with an excessive 9,152-byte
request now succeeds with a 406-token estimate budget, two context exemplars
and 1,589 observed input tokens; its before/after hashes and statuses are
recorded without text. Earlier incomplete cohorts are excluded: one link run
had 52 successful model calls and one prompt-length refusal, and the earlier
triage call total is unavailable (pm-jev-w1zj). The 153 count covers only the two
complete resumed cohorts.

To repeat the comparison on these public trackers, keep their recorded commits
and run each task serially:

```text
for task in triage link; do
  nice -n 15 pm jev eval --task "$task" \
    --from fleet/pm-jev/.agents/pm --from fleet/pm-csv/.agents/pm \
    --from fleet/pm-graph/.agents/pm --from fleet/pm-vcs/.agents/pm \
    --from fleet/pm-presets/.agents/pm --from fleet/pm-starter/.agents/pm \
    --model tev1:4b --sample 40 --seed 20261018 \
    --retrieval lexical --exemplars 4 --exemplar-tokens 1200 --json
done
```

## Configuration and privacy

Configuration belongs in the project's pm-owned settings document, resolved with
`getSettingsPath(pmRoot)` from the SDK. Add a `jev` section while preserving other
settings. There is no separate pm-jev configuration file or credential store.

```json
{
  "jev": {
    "provider": "ollama",
    "base_url": "http://localhost:11434",
    "model": "tev1:4b",
    "timeout_ms": 90000,
    "total_deadline_ms": 270000,
    "min_confidence": 0.8,
    "gate_threshold": 0.5,
    "keep_alive": "5m",
    "allow_external": false
  }
}
```

`PM_JEV_BASE_URL` and `PM_JEV_MODEL` override those settings. Without a `jev` override,
pm-jev falls back to the tracker's typed `providers.ollama` settings (`base_url`,
`model`), read through the pm SDK's `readSettings` projection — never by parsing
the settings file — and finally to its own decision-model defaults. So the full
precedence is: environment overrides, then the `jev` section, then
`providers.ollama`, then the built-in local defaults. The `providers.ollama`
fallback feeds the local provider only; hosted TypeSafe resolution ignores it, so
an Ollama endpoint can never silently become a hosted credential destination.
A non-loopback URL taken from `providers.ollama` still requires the explicit
`jev.allow_external` opt-in, exactly like any other URL source.
The per-attempt timeout is bounded to 1–600 seconds; total deadline to 1–3,600 seconds.
The default total deadline is at least 240 seconds and three per-attempt timeouts
(270 seconds with the default timeout). Settings thresholds are bounded to [0,1].
CLI probability flags outside that range fail. Dedupe defaults to 8 candidates, capped
at 32; invalid limits fall back to the default.
Ollama `keep_alive` accepts finite seconds (including zero or negative values), or
a duration such as `5m`; the default is `5m`. It is omitted for hosted TypeSafe calls.

Hosted configuration uses `provider: "typesafe"`, default base URL
`https://api.typesafe.ai`, default model `jev-latest`, runtime `TYPESAFE_API_KEY`, and
literal boolean `jev.allow_external: true`. Both the key and explicit opt-in are
required. Hosted credential destinations must use HTTPS. A custom HTTPS origin
(including a different port) must be supplied through `PM_JEV_BASE_URL`; tracker
settings alone cannot authorize it. A string `"true"` does not opt in.
Any non-loopback URL also requires opt-in,
even if the provider is named `ollama`; redirects are rejected. Credentials, query
strings and fragments are refused in the base URL. Request bodies are never logged,
and provider error bodies are omitted from public diagnostics.

External opt-in transfers the supplied projection to the configured endpoint; the
`sensitive` question cannot undo that transfer. Review the vendor's retention and
processing terms independently before opting in. Hosted live acceptance has not run
and is deferred until an API key and owner approval are available. This work sends no
requests to the hosted TypeSafe API.

The official SDK owns decision HTTP, timeout and retry behavior. pm-jev permits at most
two retries after the initial attempt for SDK retryable failures, including 429/529,
under an abort-enforced total deadline. The SDK's model listing is tried first. Local
Ollama 0.35.1 returns an incompatible OpenAI-shaped `/v1/models` payload, so discovery
falls back to `/api/tags` filtered on the `decision` capability. Discovery shares one
total deadline across both surfaces. Missing local models suggest `ollama pull`.

## Library

```ts
import { resolvePmRoot } from "@unbrained/pm-cli/sdk";
import {
  createJevClient,
  parseQuestionsDocument,
  projectItemState,
  requireCallableEndpoint,
  resolveJevEndpoint,
  runDecision,
} from "pm-jev";

const pmRoot = resolvePmRoot(process.cwd());
const resolved = await resolveJevEndpoint(pmRoot, process.env);
const config = requireCallableEndpoint(resolved);
const client = createJevClient(resolved, process.env);
const questions = parseQuestionsDocument({
  broken: { type: "noul", instructions: "Does the item describe broken behavior?" },
});
const state = projectItemState({
  id: "synthetic-example", title: "Login crashes", type: "Issue",
  status: "open", tags: [], description: "An unhandled exception closes login",
});
const result = await runDecision(client, config, state, questions);
```

`runDecision` accepts an already-configured official SDK client. Library callers are
responsible for using the gated client factory, projecting their state and authorizing
any subsequent actions. Library inference itself never mutates a tracker.

## Verification and release boundary

```text
npm test
npm run coverage
npm run typecheck
npm run lint
npm run duplication
npm run docstring
pm health --strict-exit --json
npm run test:live
npm run test:install
npm run release:check
```

Unit/integration tests use `node:test`, a real in-process HTTP server, the official
TypeSafe client, the SDK's `createExtensionTestHarness`, and real disposable trackers
initialized by `pm init`. Coverage inventories every source file, including scripts,
and enforces 100% statements, branches, functions and lines with no source exemptions.
The docstring gate uses both the fleet analyzer and a full TypeScript syntax tree to
check every function, callback and export. CI checks Node 22/26, lint, duplication,
coverage, pm health, package contents, production dependencies, changelog and publication
attestation, plus Bun dependency installation. CodeQL and Dependabot workflows are included.

`test:live` calls the real local tev1 model for triage, dedupe, mixed ask,
positive gate and secret/clean safety gates using synthetic data. It requires
Ollama and runs separately from CI. `test:install` exercises library imports
with npm and Bun, activates the tarball directly with `pm package install`, and runs
host triage through npx and bunx against a deterministic local HTTP fixture.
See [the v0 validation receipt](docs/v0-validation.md) for measured evidence.

The daily release workflow generates CHANGELOG.md and release notes with pm-changelog.
The published section overrides in `package.json` retain the historical entries
verified against `pm-jev@2026.12.14` on npm. The `headingTag` fields select the
original release dates for 2026.11.29, 2026.11.19 and 2026.11.16 while their
bodies come from `v2026.12.14`. The November 26 section uses `v2026.11.26`
for both. Fetch release tags before running `npm run changelog:full` or
`npm run changelog:check`. The JSON release rows describe tracker items and
dependency attribution. The `published_section_overrides` Markdown carries
the archived release prose and records the explicit heading source when set.
Generation and drift checks include closed and in-progress implementations;
tracker closure remains the orchestrator's verification step.
Dependency installation, builds, checks and packing run with
`contents: read` and no persisted checkout credentials. The publishing job downloads
the verified tarball, runs no repository scripts or package dependency installation,
and uses npm OIDC. Git credentials are provided only to push steps; protected release
metadata must land on main with the verified tree before publishing. A second release
on the same Vienna calendar day is refused.

This package has bounded synthetic and public-tracker evidence; the measurements above define its calibration scope.
The [vendor's model limitations](https://docs.typesafe.ai/model-jaggedness/jev-1.13)
include literal interpretation, adversarial state, option-order effects, and weak math,
dates/counting and multi-hop reasoning. Gate thresholds need workload-specific evaluation;
false positives and false negatives remain possible. Rust/OpenAPI parity and hosted
acceptance remain deferred tracker issues.
The opt-in [synthetic calibration harness](docs/threshold-calibration.md) generates
versioned noul and type-classification corpora and measures local Ollama reliability curves with
`npm run calibration`; tests require no Ollama. Its model-specific recommendations
are advisory and do not change the provisional defaults automatically.

## Offline decision-policy replay

Compare frozen minimized inputs before adopting a local policy or model:

```text
pm jev replay --recording recording.json --policy-version intake-v2 --min-probability 0.9 --json
pm jev replay --recording recording.json --policy-version intake-v2 --min-probability 0.9 --model tev1:4b
```

Default replay uses recorded answers with zero network requests. Explicit model
selection permits only an installed local Ollama decision model; hosted/cloud
providers refuse with remedies. Missing inputs and failed decisions are gaps;
paired-question disagreement and old/new abstention totals stay exact even when
`--limit 0` omits detail rows. No tracker mutation or automatic adoption occurs.

The typed SDK exports `parseReplayRecording`, `replayDecisions`,
`createOllamaReplayAdapter`, `ReplayRefusal` and the recording, policy, adapter and
report contracts. See the [guide](docs/policy-replay.md),
[example recording](examples/policy-replay.json) (one intentional gap; exits 2),
and [public tracker validation](docs/policy-replay-evidence.json). Replay also
works in a plain tracker without Git.

### Interrupted evaluations and replays

`jev eval`, `jev calibrate` and `jev replay` checkpoint inference attempts and
validated completions in private `pm-jev-partial/1` JSON receipts. Choose a stable
file with `--receipt`; otherwise each invocation uses a new file in
`.jev-receipts/` under the workspace (or beside the tracker when the host supplies no
workspace root). Keep that directory ignored and private.
The checkpoint includes completed case hashes (replay uses recording indices),
validated evaluation observations or replay comparison totals, separate attempted
and completed calls, decision-model and total inference calls (including embedding
batches), and the interruption reason. Inventory requests are not inference calls.

```text
pm jev eval --task triage --from tracker/.agents/pm --local-unverified \
  --sample 10 --receipt .jev-receipts/eval.json --max-calls 5 --run-deadline-ms 60000 --json
pm jev replay --recording recording.json --policy-version candidate-v2 \
  --min-probability 0.8 --model tev1:4b --receipt .jev-receipts/replay.json --json
```

SIGINT, timeout, provider error and call-budget exhaustion return exit 2 with a
redacted partial receipt and a remedy. Incomplete evaluation never fits or saves
calibration and never retries an inference. Reusing an explicit receipt file
returns `receipt_exists` and the previous accounting, making zero new inference
calls, without reopening sources or contacting the provider. Inspect it, then select
a new file for an intentional rerun. A checkpoint
left `running` after an uncatchable process termination reports
`process_interrupted`; an in-flight attempt has unknown usage.

Known token subtotals remain available; totals become `null` for any unreported
usage, including failed attempts. Monetary cost is `null` when the endpoint does
not report prices; zero is used only when no inference occurred. Receipts never
invent a dollar charge from tokens. Completed receipts remain on disk too.
Output uses the host's compact TOON or `--json` formatting. Receipts exclude source
text, source paths and provider error text. Local-unverified evidence stays private.
Replay recordings with an explicitly null `result` are refused as
`invalid_recording`, even without questions; omit unavailable fields to report gaps.

SDK callers can use exported `ReceiptOptions`, `PartialReceipt`, `ReceiptFailure`, `ReceiptRefusal`,
`ReceiptRun` and `withReceipt`. `replayDecisions(recording, policy, adapter, limit,
{ file, maxCalls, deadlineMs, signal })` opts into durable accounting; an adapter
receives the abort signal as its second argument. SDK cancellation reports `aborted`;
a typed timeout signal reports `timeout`, while process SIGINT reports `sigint`. `runEvaluationCommand` exposes
the typed host-command evaluation result and accepts the same CLI options through
its command context. The low-level `ReceiptRun` contract requires callers to
checkpoint minimized evidence only. `reportPriorReceipt(file)` inspects a saved
checkpoint directly without opening sources or contacting a model.


Validation: [public tracker receipt evidence](docs/partial-receipt-evidence.json).

Every workflow job granted write permissions, including CodeQL, Dependabot and
reusable workflow calls, requires the exact repository `unbraind/pm-jev`.

## Calibration drift sentries

Compare operating populations and later explicit labels with a frozen calibration
cohort, without inference or tracker writes:

```text
pm jev drift --cohorts examples/calibration-drift.json --json
```

The typed SDK exports `checkCalibrationDrift`, `parseDriftInput`,
`validateDriftReportNumbers`, `DriftRefusal` and their contracts. Reports bind the
exact model/question digests and predeclared thresholds, compare task/type/input
category distributions, and recommend abstention for drift or insufficient
labels. The compact TOON/JSON receipt omits observation details. This works
without Git. See the [strict schema, remedies and limitations](docs/calibration-drift.md),
[example](examples/calibration-drift.json), and
[read-only public-copy evidence](docs/calibration-drift-evidence.json).

Count-derived policy cutoffs use [shared exact rational arithmetic](docs/exact-cutoffs.md), including drift, empirical precision, F1 and cost selection. Drift threshold strings preserve the exact supplied decimal digits.

## Joint decision constraint witnesses

Validate selected typed answers together before applying proposals:

```text
pm jev validate --batch examples/joint-decisions.json --json
```

The example produces a two-answer witness for mutually exclusive classifications
and exits 1. `exclusive`, `requires` and conditional `relationship` constraints
explain incompatible choices while preserving every model answer. Selected
relationship additions are checked together through the host SDK's complete
tracker read and graph integrity APIs. Neither compatible nor failed batches
mutate the tracker or call a model. A pass describes the current snapshot;
writers must revalidate revisions inside their apply transaction.

SDK: `await validateJointDecisions(batch, { client })` returns a compact typed
report. Omit the client for semantic-only checks. The CLI uses compact TOON by
default or native JSON, exits 0 for compatible batches, 1 for conflicts, and 2
for typed refusals with remedies. Both paths work without Git.
See the [schema, bounds and SDK example](docs/joint-decisions.md),
[runnable batch](examples/joint-decisions.json) and
[measured public-copy evidence](docs/joint-decisions-evidence.json).

Fitted and applied cutoffs share [one threshold domain](docs/threshold-domain.md), with explicit disabled states, legacy Infinity compatibility and JSON/TOON reapplication laws. Fit lexical policies from raw pairs with `qualityObservation`; its exact portable ratio is also the runtime lexical guard input.

## Budgeted human labeling queues

```text
pm jev label-queue --input examples/label-queue.json
pm jev label-queue --input examples/label-queue.json --json
```

`selectLabelQueue(input)` and the CLI rank explicitly abstained/unlabeled case
references using exact declared uncertainty ratios, seeded ties, labeling costs,
and a declared diversity policy. Receipts count every selected or omitted case,
retain source revisions and label provenance, and exclude held-out cohorts.
Inferred labels remain proposals with `ground_truth:false`; no inference or
tracker mutation occurs. Budgets apply per invocation and reserve no shared work.

See the [contract and SDK guide](docs/label-queue.md),
[portable example](examples/label-queue.json) and
[public tracker measurements](docs/label-queue-evidence.json).

## Tokenizer-bound local admission

Local decisions now count every complete typed question prompt against the
immutable model's declared context before inference. Oversized batches refuse
with one content-free receipt stating the minimum prompt-token reduction;
questions and options are preserved. Check without inference using
`npx --no-install pm jev admit --batch node_modules/pm-jev/examples/decision-admission.json --json` (omit `--json`
for compact TOON), or use the typed `admitDecision` / `admitDecisionBatch` APIs.
Local `runDecision` results include `admission`; inference uses the admitted
`sha256:<digest>` model reference. The initial profile supports Tev1's pinned
systemone template and qwen35 byte BPE tokenizer. Unknown profiles refuse with
a remedy. See [limits, refusals and SDK usage](docs/decision-admission.md).
