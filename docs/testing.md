# Testing

## Choose the smallest useful run

| Question | Command | Scope |
|---|---|---|
| Can a wired host publish a recipe, find its ID, and remove it from search after deprecation? | `npm run test:e2e` | One isolated host. Also exercises Guard, provider reload, tool context and language selection. |
| Does a specific change work? | `npm test -- test/unit/GenerateTaskManager.test.ts` | Supply one or more paths. Use `-t` for a specific behavior. |
| Is the main request path still healthy? | `npm run test:quick` | Eight files covering project scope, jobs, session outcomes, strict dispatch, tool wiring, write receipts, search metadata and the end-to-end file. |
| Does the regular host suite pass? | `npm run test:host` | The host and shutdown projects, including the end-to-end file. |
| Do the real artifact, recovery and project-fact paths work? | `npm run test:system` | The three system files listed below. |
| Is the change ready to submit? | `npm test` | All projects in one run. The existing unit, integration and coverage scripts keep their original responsibilities. |

Host and system cover the full suite without overlap. The quick checks are part of host. Choose the scope you need. A full run already includes both groups. The quick run still needs the usual local dependencies. Keep the built packages available during verification. The strict loader intentionally detects a missing or changed build. The live model checks remain conditional on the provider credentials described in [LlmConnectivity](../test/integration/LlmConnectivity.test.ts).

The [Vitest configuration](../vitest.config.ts) assigns new files to the host project by default. Three files exercise expensive workspace boundaries.

- [StrictRecipePipelineFacade](../test/integration/StrictRecipePipelineFacade.integration.test.ts) checks strict publication, replay, and tampering. A suite prepares the package archives once. Each project receives its own archive files, evidence, manifest and database. Tests that intentionally change package roots create their own snapshot.
- [StrictExternalSetupRecovery](../test/unit/StrictExternalSetupRecovery.test.ts) verifies recovery in fresh processes and exercises real daemon replacement.
- [ProjectContextCertifiedAdapters](../test/unit/ProjectContextCertifiedAdapters.test.ts) checks ownership across real project files and SQLite-backed source graphs.

Node loads compiled Core and Agent modules from their resolved package entry directories. Vitest transforms host code and isolates test files. [ShutdownCoordinator](../test/integration/ShutdownCoordinator.test.ts) uses Vitest's module loader to reset its exported singleton between cases. When a new test requires a dependency singleton to be reloaded, check that the state is fresh on the second invocation too.

## Unit Tests

- `npm run test:unit` runs the complete unit suite. It includes sandbox tests that need an environment allowed to bind `127.0.0.1` and run `sandbox-exec`.
- `npm run test:unit:codex` runs the Codex sandbox-safe unit baseline. It uses the same unit scope but excludes:
  - `test/unit/SandboxNetworkProxy.test.ts`

Use `test:unit:codex` inside restricted Codex desktop sessions. Use the full `test:unit` before release or when validating sandbox behavior.

The host suite runs up to four workers by default because recovery and build tests also spawn processes. Use `--maxWorkers` to override this for a focused run; keep the normal timeout and assertion limits. Test setup allocates temporary data roots per worker. Do not supply one shared `ALEMBIC_HOME` or `ALEMBIC_PROJECT_DIR` to a parallel full suite.

## Test ownership

Keep one primary test for each observation. This table maps previous suites to the checks that own those behaviors.

| Behavior | Primary check |
|---|---|
| Gateway reads, writes, candidate payloads, source labels, audit and recovery after handler failure | [GatewayChain](../test/integration/GatewayChain.test.ts) uses one bootstrap for the previous FullFlow and GatewayChain cases. |
| Service resolution and reuse | [ServiceContainer](../test/integration/ServiceContainer.test.ts) checks identities and required methods. [FullPipeline](../test/e2e/FullPipeline.test.ts) checks user-visible effects. |
| Candidate state and publication | [DomainLifecycle](../test/integration/DomainLifecycle.test.ts) owns the six-state transition matrix and the confidence routing previously checked in KnowledgeGovernance. [KnowledgeCRUD](../test/integration/KnowledgeCRUD.test.ts) keeps its router disabled to exercise pending entries. The wired end-to-end path verifies staging. |
| Test mode and terminal tool selection | [TestMode](../test/unit/TestMode.test.ts) passes real environment settings through the stage selection API, including the previous GenerateTerminalToolset cases. |

Agent internals are tested in `AlembicAgent`: SDK wire formats, model routing, runtime policies, successful tool receipts, event request/reply, and registry projection. Extend the existing owner suite when these contracts change. Main consumes the built `@alembic/agent` entry points and tests its host behavior through `AgentPublicSurfaceSmoke`, `MainToolAvailability`, `ToolContextFactory`, `ToolContextScope`, and the generate/runtime tests.

Embedding configuration and host lifecycle belong here: the provider, isolation, route and generation tests use the real Core adapters with controlled HTTP and temporary storage. The direct Core indexing integration fixture must represent stored chunks with real producer/source metadata; an attempted operation or partial object is not evidence that indexing or persistence completed.

Before removing a duplicate test, map its meaningful positive and negative cases to owner coverage and retain a Main consumer test for the actual adapter. SDK mocks must use real `Response` objects and valid protocol payloads. Gate fixtures must include confirmed tool results, and request/reply tests must publish a distinct correlated reply. Never weaken production validation to preserve an obsolete fixture.

## Strict independent review and recovery

Run `npm test -- test/integration/StrictRecipePipelineFacade.integration.test.ts -t G2` to exercise the host with a deterministic reviewer, real package entry points and a temporary private database.

A successful producer stage supplies candidate expressions. It does not authorize a write. The host first obtains G1 and admission receipts for an unchanged fingerprint. An admission match follows the existing disposition path with its verified target. On the admit path the Agent projects its independent assessment using Core's G2 rules. The admission result and the reviewer's duplicate opinion are separate evidence.

| Review result | Host behavior |
| --- | --- |
| Unscored rejection | Save a failed gate return with the original reason. Never invent scores. |
| Reject, including an unsupported novelty or a duplicate or merge opinion | Bind the rejection to the G2 receipt. Do not persist that proposal. Unresolved proposals prevent publication. |
| Revise, no successor | Save the decision and stop with `STRICT_G2_REVISION_REQUIRED`. The host does not generate a replacement on its own. |
| Revise, matching revised child supplied | Retain the previous version as historical. Only the successor can satisfy the outstanding review after fresh admission and evaluation. Further requests for revision after two repairs are rejected. |
| Pass | Require both decisions to approve the same revision, then verify persistence, publication and readback separately. |

The checkpoint stores structured decisions before any candidate write. Resume verifies the stored decision, its input binding and the journal's sealed review manifest. Do not edit or delete failed decisions to retry. A historical finalized run may be verified read-only. An unfinished legacy batch without review evidence must restart under a new authorization.
