# Changelog

## 2027.1.2 - 2027-01-02

### Fixed

- Require pm 2026.11.2, because older versions cannot install the package ([pm-jev-minimum-pm](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-minimum-pm.toon))

### Security

- Use a patched glob in the coverage tool ([pm-jev-glob-15](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-glob-15.toon))

## 2027.1.1 - 2027-01-01

### Fixed

- Make the pm-jev README useful before a model is installed ([pm-jev-readme-walk](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-readme-walk.toon))

### Dependencies

- Bump jscpd ([#240](https://github.com/unbraind/pm-jev/pull/240))
- Bump minimatch from 11.0.12 to 11.0.31 ([#238](https://github.com/unbraind/pm-jev/pull/238))

## 2026.12.31 - 2026-12-31

### Closed

- Closed: Daily gated issue sync is failing ([pm-jev-github-21e139da0658-229](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-229.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#236](https://github.com/unbraind/pm-jev/pull/236))

## 2026.12.30 - 2026-12-30

### Fixed

- Registry recovery needs exact packed-artifact provenance verification ([pm-jev-5jw9](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-5jw9.toon)) (recorded late, declared release v2026.11.16)
- Update the development coverage toolchain for glob cancellation advisory ([pm-jev-dev-glob-cancellation](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-dev-glob-cancellation.toon)) (recorded late, declared release v2026.12.13)
- The daily issue sync fails with the pinned pm-github ([pm-jev-sync-pin-2026-12-29](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-sync-pin-2026-12-29.toon))

### Other

- Adopt the released reusable Daily Release caller ([pm-jev-release-caller-rollout](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/tasks/pm-jev-release-caller-rollout.toon)) (recorded late, declared release v2026.11.16)
- Use the unbrained commit identity ([pm-jev-identity-unbrained](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-identity-unbrained.toon)) (recorded late, declared release v2026.11.19)

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#233](https://github.com/unbraind/pm-jev/pull/233))

## 2026.12.29 - 2026-12-29

### Fixed

- The create guard and triage do not know item types of other packages ([pm-jev-package-types](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-package-types.toon))
- A long line holds up the redaction of a source error ([pm-jev-linear-email](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-linear-email.toon))

### Other

- Describe the needed options of ask, gate and calibrate ([pm-jev-needed-options](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/tasks/pm-jev-needed-options.toon))

### Dependencies

- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#224](https://github.com/unbraind/pm-jev/pull/224))
- Bump the pm-toolchain group with 3 updates ([#225](https://github.com/unbraind/pm-jev/pull/225))
- Bump the pm-github-workflows group with 2 updates ([#223](https://github.com/unbraind/pm-jev/pull/223))

## 2026.12.28 - 2026-12-28

### Other

- Describe the declarations that the docstring check did not see ([pm-jev-docstrings-after-interfaces](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-docstrings-after-interfaces.toon))

## 2026.12.25 - 2026-12-25

### Dependencies

- Bump @huggingface/tokenizers ([#218](https://github.com/unbraind/pm-jev/pull/218))
- Bump pm-changelog ([#217](https://github.com/unbraind/pm-jev/pull/217))

## 2026.12.24 - 2026-12-24

### Fixed

- Authenticate CI release lookups and continue merged releases from their tag ([pm-jev-ci-token-continuation](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-ci-token-continuation.toon))

### Dependencies

- Bump the dependencies group across 1 directory with 3 updates ([#211](https://github.com/unbraind/pm-jev/pull/211))

## 2026.12.23 - 2026-12-23

### Fixed

- Read jev settings through the SDK section API and refuse malformed settings ([pm-jev-settings-section-171](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-settings-section-171.toon))
- README still says the published package is unreleased ([pm-jev-published-readme-169](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-published-readme-169.toon))

### Closed

- Closed: Preserve PM Jev’s published changelog when upgrading the PM toolchain ([pm-jev-github-21e139da0658-188](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-188.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#210](https://github.com/unbraind/pm-jev/pull/210))

## 2026.12.22 - 2026-12-22

### Dependencies

- Bump the pm-github-workflows group with 2 updates ([#152](https://github.com/unbraind/pm-jev/pull/152))

## 2026.12.21 - 2026-12-21

### Dependencies

- Bump the codeql-action group with 2 updates ([#208](https://github.com/unbraind/pm-jev/pull/208))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#209](https://github.com/unbraind/pm-jev/pull/209))

## 2026.12.19 - 2026-12-19

### Dependencies

- Bump the dependencies group with 3 updates ([#206](https://github.com/unbraind/pm-jev/pull/206))
- Bump pm-ops ([#205](https://github.com/unbraind/pm-jev/pull/205))

## 2026.12.18 - 2026-12-18

### Fixed

- Use pm-changelog own-tag headings for published sections ([pm-jev-github-21e139da0658-199](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-199.toon))

### Dependencies

- Bump the pm-toolchain group with 2 updates ([#203](https://github.com/unbraind/pm-jev/pull/203))

## 2026.12.17 - 2026-12-17

### Fixed

- Daily Release preparation fails: the published-changelog test needs an Unreleased heading that a release commit no longer has ([pm-jev-github-21e139da0658-194](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-194.toon))
- Restore published changelog sections before releasing 2026.12.16 ([pm-jev-github-21e139da0658-191](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-191.toon))

### Dependencies

- Bump pm-ops ([#198](https://github.com/unbraind/pm-jev/pull/198))

## 2026.12.16 - 2026-12-16

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#187](https://github.com/unbraind/pm-jev/pull/187))

## 2026.12.14 - 2026-12-14

### Dependencies

- Bump the dependencies group with 4 updates ([#185](https://github.com/unbraind/pm-jev/pull/185))
- Bump the codeql-action group with 2 updates ([#183](https://github.com/unbraind/pm-jev/pull/183))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#184](https://github.com/unbraind/pm-jev/pull/184))

## 2026.12.13 - 2026-12-13

### Security

- Clear the moderate glob advisories in the development dependency graph ([pm-jev-cy0e](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/tasks/pm-jev-cy0e.toon))

## 2026.12.12 - 2026-12-12

### Dependencies

- Bump the dependencies group with 2 updates ([#178](https://github.com/unbraind/pm-jev/pull/178))

## 2026.12.11 - 2026-12-11

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#165](https://github.com/unbraind/pm-jev/pull/165))

## 2026.12.10 - 2026-12-10

No changes.

## 2026.12.9 - 2026-12-09

No changes.

## 2026.12.8 - 2026-12-08

### Dependencies

- Bump actions/setup-node from 7.1.0 to 7.2.0 ([#164](https://github.com/unbraind/pm-jev/pull/164))
- Bump the dependencies group with 4 updates ([#166](https://github.com/unbraind/pm-jev/pull/166))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#153](https://github.com/unbraind/pm-jev/pull/153))
- Bump cross-spawn from 7.0.6 to 7.1.2 ([#157](https://github.com/unbraind/pm-jev/pull/157))
- Bump the codeql-action group across 1 directory with 2 updates ([#151](https://github.com/unbraind/pm-jev/pull/151))

## 2026.12.5 - 2026-12-05

### Dependencies

- Bump the pm-toolchain group with 2 updates ([#162](https://github.com/unbraind/pm-jev/pull/162))

## 2026.12.4 - 2026-12-04

### Dependencies

- Bump @unbrained/pm-cli ([#160](https://github.com/unbraind/pm-jev/pull/160))
- Bump @unbrained/pm-cli from 2026.11.28 to 2026.11.29 in the pm-toolchain group ([#159](https://github.com/unbraind/pm-jev/pull/159))

## 2026.11.29 - 2026-11-29

### Fixed

- Isolate Git writes in prepare, release-attestation and source-diagnostic test checkouts ([pm-jev-github-21e139da0658-145](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-145.toon))
- Test fixture can initialize its enclosing Git checkout instead of its own temporary tracker ([pm-jev-github-21e139da0658-116](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-116.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#156](https://github.com/unbraind/pm-jev/pull/156))
- Bump the dependencies group across 1 directory with 2 updates ([#155](https://github.com/unbraind/pm-jev/pull/155))
- Bump the pm-toolchain group with 3 updates ([#154](https://github.com/unbraind/pm-jev/pull/154))

## 2026.11.26 - 2026-11-26

### Dependencies

- Bump unbraind/pm-ops/.github/workflows/daily-release.yml from 2026.11.20 to 2026.11.22 ([#140](https://github.com/unbraind/pm-jev/pull/140))

## 2026.11.25 - 2026-11-25

### Other

- Adopt pm-cli 2026.11.24 host-aligned SDK behaviour ([pm-jev-sdk-host-alignment](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-sdk-host-alignment.toon))

### Closed

- Closed: Release timeout asks for workflow approval after automatic approval succeeded ([pm-jev-github-21e139da0658-89](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-89.toon))

## 2026.11.24 - 2026-11-24

### Dependencies

- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#132](https://github.com/unbraind/pm-jev/pull/132))
- Bump unbraind/pm-ops/.github/workflows/daily-release.yml ([#134](https://github.com/unbraind/pm-jev/pull/134))
- Bump the codeql-action group with 2 updates ([#131](https://github.com/unbraind/pm-jev/pull/131))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml from 2026.11.15 to 2026.11.19 ([#133](https://github.com/unbraind/pm-jev/pull/133))
- Bump the dependencies group with 2 updates ([#135](https://github.com/unbraind/pm-jev/pull/135))

## 2026.11.19 - 2026-11-19

### Added

- Screen proposed items through a typed pre-create duplicate guard ([pm-jev-pre-create-guard](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-pre-create-guard.toon))

### Dependencies

- Bump eslint ([#124](https://github.com/unbraind/pm-jev/pull/124))

## 2026.11.16 - 2026-11-16

### Other

- Split quick PR checks from exhaustive local CI ([pm-jev-ci-v2](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/tasks/pm-jev-ci-v2.toon))
- Adopt pm-cli option contract and current pm-toolchain ([pm-jev-option-contract-1114](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-option-contract-1114.toon))

### Dependencies

- Bump the dependencies group with 3 updates ([#121](https://github.com/unbraind/pm-jev/pull/121))
- Bump jscpd ([#112](https://github.com/unbraind/pm-jev/pull/112))
- Bump the pm-toolchain group across 1 directory with 3 updates ([#106](https://github.com/unbraind/pm-jev/pull/106))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#109](https://github.com/unbraind/pm-jev/pull/109))
- Bump the codeql-action group across 1 directory with 2 updates ([#107](https://github.com/unbraind/pm-jev/pull/107))
- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#108](https://github.com/unbraind/pm-jev/pull/108))

## 2026.11.7 - 2026-11-07

### Fixed

- Count choice options from the JSON request representation ([pm-jev-undefined-choice-admission](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-undefined-choice-admission.toon))
- Refuse ambiguous native model aliases before replay pinning ([pm-jev-replay-ambiguity](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-replay-ambiguity.toon))

### Closed

- Closed: Admission counts undefined choice entries that disappear from the inference request ([pm-jev-github-21e139da0658-101](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-101.toon))
- Closed: Replay bypasses ambiguous_model admission by pinning the first equivalent inventory entry ([pm-jev-github-21e139da0658-100](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-100.toon))

## 2026.11.6 - 2026-11-06

### Added

- Refuse local decisions that exceed digest-bound tokenizer context ([pm-jev-tokenizer-admission](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-tokenizer-admission.toon))

### Fixed

- Retry packed admission fixture teardown within a finite bound ([pm-jev-admission-teardown](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-admission-teardown.toon))
- PR \#92 rejects valid Unicode after item-state truncation splits a surrogate pair ([pm-jev-github-21e139da0658-94](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-94.toon))
- PR \#92 admission rejects equivalent native Ollama model references ([pm-jev-github-21e139da0658-93](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-93.toon))
- SDK 2026.10.30 upgrade aborts five native-state regressions on placeholder parent fixtures ([pm-jev-github-21e139da0658-84](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-84.toon))
- Release version replacement updates a comment instead of the exported extension identity ([pm-jev-nl5n](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-nl5n.toon))

### Closed

- Closed: Make packed admission smoke teardown resilient to ENOTEMPTY after successful commands ([pm-jev-github-21e139da0658-98](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-98.toon))

### Dependencies

- Bump the dependencies group with 2 updates ([#97](https://github.com/unbraind/pm-jev/pull/97))
- Bump the pm-toolchain group across 1 directory with 3 updates ([#83](https://github.com/unbraind/pm-jev/pull/83))

## 2026.11.4 - 2026-11-04

### Changed

- Update triage and link backlog tests for typed host lookup refusals on the pinned toolchain ([pm-jev-6fs0](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-6fs0.toon))

### Fixed

- Daily release never publishes: npm reads release-artifact/package.tgz as a GitHub repository ([pm-jev-tl8w](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-tl8w.toon))

### Closed

- Closed: Release publish resolves verified tarball argument as a GitHub SSH repository ([pm-jev-github-21e139da0658-62](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-github-21e139da0658-62.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#75](https://github.com/unbraind/pm-jev/pull/75))
- Bump the dependencies group across 1 directory with 4 updates ([#76](https://github.com/unbraind/pm-jev/pull/76))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#78](https://github.com/unbraind/pm-jev/pull/78))
- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#77](https://github.com/unbraind/pm-jev/pull/77))

## 2026.10.31 - 2026-10-31

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#72](https://github.com/unbraind/pm-jev/pull/72))

## 2026.10.30 - 2026-10-30

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#69](https://github.com/unbraind/pm-jev/pull/69))

## 2026.10.29 - 2026-10-29

### Added

- Queue budgeted human labeling with deterministic uncertainty and diversity selection ([pm-jev-h8hx](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-h8hx.toon))
- Explain incompatible joint decision proposals before apply ([pm-jev-79ht](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-79ht.toon))

### Dependencies

- Bump the pm-toolchain group with 3 updates ([#64](https://github.com/unbraind/pm-jev/pull/64))

## 2026.10.28 - 2026-10-28

### Added

- Detect calibration population and explicit-label drift without inference ([pm-jev-t1h1](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-t1h1.toon))
- Compare frozen decision proposals before adopting a local policy ([pm-jev-7esl](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-7esl.toon))
- Explain typed decisions by bounded evidence removal ([pm-jev-ygvl](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-ygvl.toon))
- Select measured cost-sensitive abstention policies ([pm-jev-do7y](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-do7y.toon))
- pm-jev packaging, gates and CI ([pm-jev-0q58](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-0q58.toon))
- Detect existing duplicate items with calibrated pair decisions ([pm-jev-vouf](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-vouf.toon))
- Retrieve same-tracker labelled exemplars for evaluation and calibration ([pm-jev-f4ba](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-f4ba.toon))
- Evaluate decisions against public tracker ground truth ([pm-jev-82ip](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-82ip.toon))
- Fit and validate repository-separated decision calibration ([pm-jev-hx9w](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-hx9w.toon))
- Propose typed relationship edges with the local decision model ([pm-jev-3ntg](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-3ntg.toon))
- pm-jev triage command: batched typed decisions over one item ([pm-jev-f5zk](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-f5zk.toon))
- pm-jev provider config and privacy gate ([pm-jev-ny9g](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-ny9g.toon))
- pm-jev dedupe command: model-confirmed duplicate screening before create ([pm-jev-m9v5](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-m9v5.toon))
- pm-jev ask command: caller-defined typed questions against an item ([pm-jev-2e0n](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-2e0n.toon))
- pm-jev gate command: calibrated noul exit gate for agents and CI ([pm-jev-nn3x](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-nn3x.toon))
- pm-jev models and doctor commands ([pm-jev-f8t5](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-f8t5.toon))
- Compact decision output for agent context budgets ([pm-jev-qriu](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-qriu.toon))
- Batch open backlog triage with bounded streaming and stable receipts ([pm-jev-k8qe](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/features/pm-jev-k8qe.toon))

### Changed

- Adopt pm-github 2026.10.16: default-branch-safe gated sync and daily gated closeout PRs ([pm-jev-qlnw](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-qlnw.toon))
- Enable the gated GitHub issue sync and drop the braces chain ([pm-jev-maint1014](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-maint1014.toon))

### Fixed

- Resolve development glob toolchain audit findings without downgrading fleet gates ([pm-jev-2rp1](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-2rp1.toon))
- Preserve unknown token usage after TypeSafe SDK update ([pm-jev-ls5n](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-ls5n.toon))
- Name evaluation source failures and support local tracker reads without GitHub ([pm-jev-0s07](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-0s07.toon))
- Preserve partial evaluation receipts and call counts on interruption ([pm-jev-w1zj](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-w1zj.toon))
- Calibrate triage type proposals for projects with many item types ([pm-jev-2mg8](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-2mg8.toon))
- Synthetic threshold calibration dataset and local harness ([pm-jev-6uoz](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-6uoz.toon))
- Port best-effort CI approval and release-notes resume into the release workflow (Greptile PR 1) ([pm-jev-uqu6](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-uqu6.toon))
- Address PR 1 eight CodeRabbit review findings ([pm-jev-3zuo](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-3zuo.toon))
- Gate outcomes need explicit proposition and expected-result semantics ([pm-jev-43xa](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/issues/pm-jev-43xa.toon))

### Other

- Stop Hound from linting generated dist/ output ([pm-jev-hound-generated-dist](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-hound-generated-dist.toon))
- Release readiness behind PM_RELEASE_APPROVED ([pm-jev-release-gate](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/chores/pm-jev-release-gate.toon))
- Preserve Unicode exemplar retrieval and UTF-8 prompt budgets ([pm-jev-sdk-unicode](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/tasks/pm-jev-sdk-unicode.toon))
- pm-jev: typed local-first System One decisions for pm items ([pm-jev-0w3q](https://github.com/unbraind/pm-jev/blob/main/.agents/pm/epics/pm-jev-0w3q.toon))

### Dependencies

- Bump the pm-toolchain group across 1 directory with 3 updates ([#59](https://github.com/unbraind/pm-jev/pull/59))
- Bump @toon-format/toon ([#60](https://github.com/unbraind/pm-jev/pull/60))
- Bump the codeql-action group across 1 directory with 2 updates ([#54](https://github.com/unbraind/pm-jev/pull/54))
- Bump unbraind/pm-github/.github/workflows/pm-github-sync.yml ([#56](https://github.com/unbraind/pm-jev/pull/56))
- Bump unbraind/pm-github/.github/workflows/pm-github-closeout.yml ([#55](https://github.com/unbraind/pm-jev/pull/55))
- Bump the dependencies group across 1 directory with 2 updates ([#53](https://github.com/unbraind/pm-jev/pull/53))
- Bump the pm-toolchain group with 3 updates ([#52](https://github.com/unbraind/pm-jev/pull/52))
- Bump jscpd ([#46](https://github.com/unbraind/pm-jev/pull/46))
- Bump the pm-toolchain group across 1 directory with 3 updates ([#38](https://github.com/unbraind/pm-jev/pull/38))
- Bump the pm-toolchain group with 2 updates ([#35](https://github.com/unbraind/pm-jev/pull/35))
- Bump the dependencies group across 1 directory with 2 updates ([#32](https://github.com/unbraind/pm-jev/pull/32))
- Bump the pm-toolchain group with 3 updates ([#31](https://github.com/unbraind/pm-jev/pull/31))
- Bump the codeql-action group with 2 updates ([#33](https://github.com/unbraind/pm-jev/pull/33))
- Bump the pm-toolchain group with 2 updates ([#22](https://github.com/unbraind/pm-jev/pull/22))
- Bump the pm-toolchain group with 2 updates ([#20](https://github.com/unbraind/pm-jev/pull/20))
- Bump @unbrained/pm-cli ([#18](https://github.com/unbraind/pm-jev/pull/18))
- Bump actions/setup-node from 7.0.0 to 7.1.0 ([#14](https://github.com/unbraind/pm-jev/pull/14))
- Bump actions/download-artifact from 8.0.1 to 8.0.2 ([#15](https://github.com/unbraind/pm-jev/pull/15))
- Bump actions/upload-artifact from 7.0.1 to 7.0.2 ([#13](https://github.com/unbraind/pm-jev/pull/13))
- Bump the codeql-action group with 2 updates ([#12](https://github.com/unbraind/pm-jev/pull/12))
- Bump the dependencies group with 4 updates ([#11](https://github.com/unbraind/pm-jev/pull/11))
- Bump the pm-toolchain group with 3 updates ([#6](https://github.com/unbraind/pm-jev/pull/6))
- Bump pm-ops ([#5](https://github.com/unbraind/pm-jev/pull/5))
- Bump actions/download-artifact from 4.3.0 to 8.0.1 ([#2](https://github.com/unbraind/pm-jev/pull/2))
- Bump actions/upload-artifact from 4.6.2 to 7.0.1 ([#3](https://github.com/unbraind/pm-jev/pull/3))
