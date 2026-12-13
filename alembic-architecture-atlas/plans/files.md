# 逐文件审阅台账

2026-12-12 · 515db00eec92c5912753133a61e89832be0c5c80。符号与依赖取自 TypeScript AST。人工复核仅覆盖列出的锚点及上下文，不能外推至整份文件。未绑定锚点的测试未作断言审阅。

| 路径 | 深度 | 直接引用处 | 对应证据 |
|---|---|---:|---|
| bin/api-server.ts | 路径与分支 | 7 | E-03-01 |
| bin/cli.ts | 路径与分支 | 68 | E-01-05 · E-02-01 · E-02-02 · E-02-03 · E-02-04 · E-02-05 · E-02-08 · E-15-05 · E-16-08 · E-21-01 · E-21-02 · E-21-06 · E-J1-01 · E-J1-06 · E-J2-01 · E-J2-02 · E-J2-03 · E-J2-04 · E-J2-06 · E-J6-01 · E-OVERVIEW-01 · E-OVERVIEW-05 |
| bin/daemon-server.ts | 路径与分支 | 24 | E-01-03 · E-03-01 · E-06-05 · E-06-01 · E-06-02 · E-06-03 · E-06-04 · E-06-09 · E-19-04 · E-J1-06 · E-J1-07 · E-J1-08 · E-J5-04 |
| config/agent-extraction-boundary.json | 库存与摘要 | 0 |  |
| config/constitution.yaml | 库存与摘要 | 0 |  |
| config/core-import-boundary.json | 库存与摘要 | 0 |  |
| config/default.json | 库存与摘要 | 0 |  |
| config/doctrine-lint.json | 库存与摘要 | 0 |  |
| config/layer-contract.json | 库存与摘要 | 0 |  |
| config/naming-lint.json | 库存与摘要 | 0 |  |
| config/repo-boundary-ratchet.json | 库存与摘要 | 0 |  |
| config/shared-asset-manifest.json | 路径与分支 | 0 | E-01-04 |
| docs/declared-effects.md | 库存与摘要 | 0 |  |
| docs/embedding-and-llm.md | 库存与摘要 | 0 |  |
| docs/environment-variables.md | 库存与摘要 | 0 |  |
| docs/internal-semantics.md | 库存与摘要 | 0 |  |
| docs/realtime-delivery-contract.md | 库存与摘要 | 0 |  |
| docs/release-dashboard-artifacts.md | 库存与摘要 | 0 |  |
| docs/testing.md | 库存与摘要 | 0 |  |
| lib/Bootstrap.ts | 路径与分支 | 15 | E-02-01 · E-02-02 · E-03-02 · E-03-05 · E-03-06 · E-03-03 · E-03-04 · E-03-07 · E-05-04 · E-15-05 · E-J1-02 |
| lib/cli/AiScanService.ts | AST 库存 | 8 |  |
| lib/cli/CliLogger.ts | AST 库存 | 0 |  |
| lib/cli/SetupService.ts | 路径与分支 | 12 | E-05-02 · E-05-03 · E-05-05 · E-05-06 · E-J1-01 · E-J1-02 · E-J1-05 |
| lib/daemon/jobs/DaemonJobRunner.ts | 路径与分支 | 19 | E-06-02 · E-07-03 · E-07-04 · E-07-07 · E-08-06 · E-19-01 · E-19-05 · E-19-02 · E-19-06 · E-19-07 · E-19-03 · E-19-08 · E-19-04 · E-19-09 · E-19-10 · E-J4-02 · E-J5-03 · E-J5-06 · E-J5-04 · E-OBJECTS-02 · E-OBJECTS-09 · E-PRINCIPLES-05 |
| lib/daemon/jobs/DaemonJobServices.ts | 路径与分支 | 6 | E-OBJECTS-07 |
| lib/daemon/jobs/DaemonJobWorkflowHelpers.ts | 路径与分支 | 4 | E-10-05 |
| lib/daemon/jobs/DaemonJobWorkflowTypes.ts | AST 库存 | 6 |  |
| lib/daemon/jobs/bootstrapStatusClassification.ts | 路径与分支 | 1 | E-19-06 · E-19-07 · E-PRINCIPLES-05 |
| lib/daemon/observability/JobDisplaySnapshotStore.ts | 路径与分支 | 5 | E-08-06 · E-08-05 · E-08-07 · E-08-08 · E-J4-05 |
| lib/daemon/observability/JobProcessEventArtifacts.ts | AST 库存 | 5 |  |
| lib/daemon/observability/JobProcessEventRecorder.ts | 路径与分支 | 1 | E-08-01 · E-08-02 · E-08-04 · E-J4-07 |
| lib/daemon/observability/PcvObservabilityLinkage.ts | AST 库存 | 3 |  |
| lib/daemon/runtime/DaemonSupervisor.ts | 路径与分支 | 8 | E-06-05 · E-06-06 · E-06-07 · E-06-08 |
| lib/daemon/runtime/FileMonitorStatus.ts | AST 库存 | 0 |  |
| lib/daemon/runtime/LaunchdAutostart.ts | AST 库存 | 7 |  |
| lib/daemon/runtime/ProjectRuntimeControl.ts | 路径与分支 | 9 | E-J1-06 · E-J6-01 · E-J6-06 · E-J6-02 · E-J6-07 · E-J6-03 · E-J6-04 · E-J6-05 · E-OVERVIEW-01 · E-PRINCIPLES-01 |
| lib/daemon/runtime/ProjectRuntimeSourceOfTruth.ts | AST 库存 | 2 |  |
| lib/daemon/runtime/RuntimeBoundary.ts | AST 库存 | 2 |  |
| lib/daemon/runtime/ServerStartupBoundary.ts | 路径与分支 | 1 | E-03-01 · E-03-02 · E-06-01 |
| lib/daemon/runtime/StrictDaemonQuiesce.ts | AST 库存 | 2 |  |
| lib/generated/dashboard-api-types.ts | AST 库存 | 0 |  |
| lib/governance/gateway/Gateway.ts | 路径与分支 | 4 | E-17-02 |
| lib/governance/gateway/GatewayActionRegistry.ts | 路径与分支 | 2 | E-17-02 |
| lib/http/HttpServer.ts | 路径与分支 | 40 | E-01-03 · E-07-01 · E-17-01 · E-17-02 · E-J4-01 · E-OVERVIEW-02 |
| lib/http/api-spec.ts | AST 库存 | 1 |  |
| lib/http/entrypoint-safety.ts | 路径与分支 | 1 | E-14-02 · E-14-06 · E-J3-02 |
| lib/http/express.d.ts | AST 库存 | 1 |  |
| lib/http/middleware/errorHandler.ts | 路径与分支 | 2 | E-15-04 |
| lib/http/middleware/gatewayMiddleware.ts | 路径与分支 | 2 | E-17-01 |
| lib/http/middleware/requestLogger.ts | AST 库存 | 1 |  |
| lib/http/middleware/sourceResolver.ts | AST 库存 | 2 |  |
| lib/http/middleware/validate.ts | 路径与分支 | 2 | E-07-02 · E-07-06 · E-J4-01 |
| lib/http/problem-taxonomy.ts | AST 库存 | 1 |  |
| lib/http/provider-contracts.ts | AST 库存 | 2 |  |
| lib/http/routes/ai.ts | AST 库存 | 19 |  |
| lib/http/routes/audit.ts | AST 库存 | 4 |  |
| lib/http/routes/candidates.ts | AST 库存 | 10 |  |
| lib/http/routes/commands.ts | AST 库存 | 18 |  |
| lib/http/routes/daemon.ts | 路径与分支 | 12 | E-06-03 · E-06-07 |
| lib/http/routes/evolution.ts | AST 库存 | 6 |  |
| lib/http/routes/extract.ts | AST 库存 | 8 |  |
| lib/http/routes/file-changes.ts | AST 库存 | 9 |  |
| lib/http/routes/governance.ts | AST 库存 | 2 |  |
| lib/http/routes/guard.ts | 路径与分支 | 13 | E-17-03 · E-17-04 · E-17-06 · E-17-07 · E-STORY-09 |
| lib/http/routes/guardRules.ts | 路径与分支 | 7 | E-17-01 · E-17-05 · E-17-08 · E-21-04 · E-21-05 · E-STORY-09 |
| lib/http/routes/health.ts | AST 库存 | 2 |  |
| lib/http/routes/jobs.ts | 路径与分支 | 14 | E-07-01 · E-07-02 · E-07-06 · E-07-03 · E-07-04 · E-07-05 · E-08-04 · E-08-05 · E-08-07 · E-08-08 · E-19-10 · E-J1-03 · E-J4-01 · E-J4-02 · E-J4-03 · E-J4-04 · E-J4-06 · E-J4-07 · E-J4-08 · E-J4-05 · E-OVERVIEW-02 · E-PRINCIPLES-06 |
| lib/http/routes/knowledge.ts | 路径与分支 | 8 | E-14-01 · E-14-02 · E-14-03 · E-14-04 · E-14-05 · E-14-06 · E-14-07 · E-14-08 · E-14-09 · E-15-01 · E-15-02 · E-15-03 · E-15-04 · E-15-06 · E-16-01 · E-16-02 · E-J3-01 · E-J3-02 · E-J3-05 · E-J3-03 · E-J3-06 · E-J3-07 · E-OBJECTS-05 · E-OVERVIEW-02 · E-PRINCIPLES-02 · E-STORY-07 |
| lib/http/routes/logs.ts | AST 库存 | 8 |  |
| lib/http/routes/modules.ts | AST 库存 | 14 |  |
| lib/http/routes/panorama.ts | AST 库存 | 10 |  |
| lib/http/routes/project-scope.ts | AST 库存 | 6 |  |
| lib/http/routes/projects.ts | 路径与分支 | 7 | E-J6-07 · E-J6-05 · E-J6-08 |
| lib/http/routes/recipes.ts | AST 库存 | 10 |  |
| lib/http/routes/search.ts | 路径与分支 | 14 | E-16-03 · E-16-04 · E-16-05 · E-16-06 · E-16-07 · E-J3-04 · E-J3-08 · E-PRINCIPLES-03 · E-STORY-08 |
| lib/http/routes/signals.ts | AST 库存 | 6 |  |
| lib/http/routes/skills.ts | AST 库存 | 4 |  |
| lib/http/routes/violations.ts | AST 库存 | 5 |  |
| lib/http/routes/wiki.ts | AST 库存 | 9 |  |
| lib/http/utils/dashboard-operation.ts | AST 库存 | 7 |  |
| lib/http/utils/routeHelpers.ts | AST 库存 | 2 |  |
| lib/http/utils/sse-connections.ts | AST 库存 | 1 |  |
| lib/http/utils/sse.ts | AST 库存 | 1 |  |
| lib/http/utils/tool-envelope-response.ts | AST 库存 | 2 |  |
| lib/infrastructure/audit/AuditLogger.ts | AST 库存 | 3 |  |
| lib/infrastructure/audit/AuditStore.ts | AST 库存 | 3 |  |
| lib/infrastructure/cache/CacheCoordinator.ts | 路径与分支 | 4 | E-04-07 |
| lib/infrastructure/config/AppConfigLoader.ts | 路径与分支 | 2 | E-03-05 |
| lib/infrastructure/config/RuntimeConfigLoadReceipt.ts | AST 库存 | 5 |  |
| lib/infrastructure/config/SemanticReviewTrustStore.ts | AST 库存 | 6 |  |
| lib/infrastructure/database/AuditStoreQueries.ts | AST 库存 | 1 |  |
| lib/infrastructure/database/SqliteDatabaseAccess.ts | AST 库存 | 0 |  |
| lib/infrastructure/database/StrictResetDatabaseAdapter.ts | AST 库存 | 4 |  |
| lib/infrastructure/rate-limit/RecipeSaveRateLimiter.ts | AST 库存 | 1 |  |
| lib/infrastructure/realtime/RealtimeService.ts | 路径与分支 | 5 | E-08-02 · E-08-03 |
| lib/injection/AiRuntimeStatus.ts | AST 库存 | 0 |  |
| lib/injection/ContextualEnrichment.ts | AST 库存 | 3 |  |
| lib/injection/EmbeddingProvider.ts | AST 库存 | 3 |  |
| lib/injection/ServiceContainer.ts | 路径与分支 | 17 | E-01-01 · E-02-03 · E-02-04 · E-04-01 · E-04-02 · E-04-03 · E-04-04 · E-04-05 · E-04-06 · E-04-07 |
| lib/injection/ServiceMap.ts | AST 库存 | 37 |  |
| lib/injection/modules/AgentModule.ts | 路径与分支 | 13 | E-01-02 · E-05-07 · E-13-03 |
| lib/injection/modules/AiModule.ts | 路径与分支 | 4 | E-04-05 · E-04-06 |
| lib/injection/modules/AppModule.ts | AST 库存 | 12 |  |
| lib/injection/modules/GuardModule.ts | 路径与分支 | 9 | E-17-02 · E-17-04 · E-17-07 · E-21-03 · E-21-04 · E-21-05 · E-OVERVIEW-05 |
| lib/injection/modules/InfraModule.ts | 路径与分支 | 23 | E-04-02 · E-07-03 · E-08-02 · E-OBJECTS-07 |
| lib/injection/modules/KnowledgeEvolutionModule.ts | 路径与分支 | 10 | E-14-02 · E-OBJECTS-06 · E-STORY-05 |
| lib/injection/modules/KnowledgeModule.ts | 路径与分支 | 11 | E-01-01 · E-15-01 · E-21-01 · E-OVERVIEW-03 |
| lib/injection/modules/KnowledgeRetrievalModule.ts | 路径与分支 | 10 | E-04-06 · E-16-03 · E-21-02 · E-OVERVIEW-03 |
| lib/injection/modules/SignalModule.ts | AST 库存 | 7 |  |
| lib/injection/modules/VectorModule.ts | AST 库存 | 7 |  |
| lib/platform/OpenBrowser.ts | AST 库存 | 6 |  |
| lib/project-facts/CertifiedProjectFactsRuntime.ts | 路径与分支 | 10 | E-09-01 · E-09-02 · E-09-04 · E-11-03 · E-J1-04 · E-OBJECTS-01 · E-STORY-02 |
| lib/project-facts/PanoramaCgeContract.ts | AST 库存 | 1 |  |
| lib/project-facts/PanoramaEndpointFacts.ts | AST 库存 | 6 |  |
| lib/project-facts/PanoramaEndpointView.ts | AST 库存 | 6 |  |
| lib/project-facts/ProjectContextConsumerFacts.ts | AST 库存 | 7 |  |
| lib/project-facts/ProjectContextPresenters.ts | 路径与分支 | 3 | E-J2-05 |
| lib/project-facts/ProjectContextWorkflowFacts.ts | 路径与分支 | 14 | E-12-06 · E-STORY-10 |
| lib/project-facts/ProjectMapModules.ts | AST 库存 | 6 |  |
| lib/project-scope/ProjectScopeAnalysis.ts | 路径与分支 | 5 | E-05-07 · E-09-05 · E-J1-03 · E-OBJECTS-01 · E-STORY-01 |
| lib/project-scope/ProjectScopeRegistry.ts | 路径与分支 | 5 | E-05-01 · E-05-05 · E-STORY-01 |
| lib/recipe-pipeline/README.md | 库存与摘要 | 0 |  |
| lib/recipe-pipeline/RecipePipelineFacade.ts | 路径与分支 | 9 | E-10-01 · E-10-02 · E-10-06 · E-10-07 · E-10-04 · E-10-05 · E-J1-03 · E-OBJECTS-09 · E-OBJECTS-10 · E-STORY-03 |
| lib/recipe-pipeline/curate/README.md | 库存与摘要 | 0 |  |
| lib/recipe-pipeline/generate/ColdStartWorkflow.ts | 路径与分支 | 16 | E-02-06 · E-02-07 · E-09-04 · E-10-06 · E-11-01 · E-11-03 · E-11-04 · E-11-08 · E-11-06 · E-11-07 · E-11-05 · E-J2-01 |
| lib/recipe-pipeline/generate/DeepMiningRoundGate.ts | 路径与分支 | 10 | E-10-04 · E-10-08 |
| lib/recipe-pipeline/generate/GenerateWorkflow.ts | 路径与分支 | 7 | E-02-05 · E-02-06 |
| lib/recipe-pipeline/generate/ModuleMiningSelection.ts | AST 库存 | 4 |  |
| lib/recipe-pipeline/generate/ModuleMiningWorkflow.ts | 路径与分支 | 8 | E-10-04 · E-10-09 |
| lib/recipe-pipeline/generate/README.md | 库存与摘要 | 0 |  |
| lib/recipe-pipeline/generate/completion/CompletionFinalizer.ts | AST 库存 | 5 |  |
| lib/recipe-pipeline/generate/completion/CompletionSteps.ts | AST 库存 | 8 |  |
| lib/recipe-pipeline/generate/completion/CompletionTypes.ts | AST 库存 | 0 |  |
| lib/recipe-pipeline/generate/dedup/GenerateDedupSeeder.ts | AST 库存 | 4 |  |
| lib/recipe-pipeline/generate/execution/AgentRunInputBuilders.ts | AST 库存 | 6 |  |
| lib/recipe-pipeline/generate/execution/AgentRunProcessEvents.ts | AST 库存 | 7 |  |
| lib/recipe-pipeline/generate/execution/AgentRunProjections.ts | 路径与分支 | 4 | E-13-07 · E-13-08 · E-13-04 · E-J5-01 · E-J5-05 |
| lib/recipe-pipeline/generate/execution/AiDimensionDispatcher.ts | 路径与分支 | 4 | E-02-07 · E-13-01 |
| lib/recipe-pipeline/generate/execution/AiDimensionFinalizer.ts | 路径与分支 | 10 | E-13-09 · E-J5-06 |
| lib/recipe-pipeline/generate/execution/AiDimensionPipeline.ts | 路径与分支 | 9 | E-02-08 · E-13-01 · E-13-02 · E-13-09 · E-OVERVIEW-04 · E-STORY-04 |
| lib/recipe-pipeline/generate/execution/AiDimensionPreparation.ts | 路径与分支 | 15 | E-02-08 · E-09-06 · E-09-08 · E-13-02 |
| lib/recipe-pipeline/generate/execution/AiDimensionSessionRunner.ts | 路径与分支 | 13 | E-01-02 · E-13-06 · E-13-03 · E-13-04 · E-OVERVIEW-04 · E-STORY-04 |
| lib/recipe-pipeline/generate/execution/AiDimensionTypes.ts | AST 库存 | 3 |  |
| lib/recipe-pipeline/generate/execution/BootstrapSystemRunContext.ts | AST 库存 | 1 |  |
| lib/recipe-pipeline/generate/execution/DimensionAdmission.ts | 路径与分支 | 8 | E-13-06 |
| lib/recipe-pipeline/generate/execution/DimensionContext.ts | AST 库存 | 0 |  |
| lib/recipe-pipeline/generate/execution/DimensionRestoreState.ts | AST 库存 | 7 |  |
| lib/recipe-pipeline/generate/execution/DimensionRuntimeBuilder.ts | AST 库存 | 15 |  |
| lib/recipe-pipeline/generate/execution/GenerateConsumers.ts | AST 库存 | 1 |  |
| lib/recipe-pipeline/generate/execution/PcvStageNodeMap.ts | AST 库存 | 5 |  |
| lib/recipe-pipeline/generate/execution/ReportAugmenters.ts | AST 库存 | 9 |  |
| lib/recipe-pipeline/generate/execution/RescanContext.ts | AST 库存 | 2 |  |
| lib/recipe-pipeline/generate/execution/RuntimeInitializer.ts | AST 库存 | 9 |  |
| lib/recipe-pipeline/generate/execution/SessionExecutionBuilder.ts | 路径与分支 | 11 | E-13-06 · E-13-07 · E-J5-05 |
| lib/recipe-pipeline/generate/execution/TaskManagerDispatch.ts | 路径与分支 | 2 | E-02-07 · E-02-08 · E-11-08 · E-11-05 · E-13-01 |
| lib/recipe-pipeline/generate/execution/consumers/CandidateAccounting.ts | 路径与分支 | 3 | E-13-05 · E-J5-02 · E-OBJECTS-04 · E-STORY-06 |
| lib/recipe-pipeline/generate/execution/consumers/DimensionResultConsumer.ts | 路径与分支 | 11 | E-13-05 · E-J5-01 · E-J5-02 · E-OBJECTS-08 · E-STORY-06 |
| lib/recipe-pipeline/generate/execution/consumers/RecipeVectorGenerationConsumer.ts | 路径与分支 | 3 | E-11-07 |
| lib/recipe-pipeline/generate/execution/consumers/SessionResultConsumer.ts | AST 库存 | 5 |  |
| lib/recipe-pipeline/generate/execution/consumers/SourceRefSyncConsumer.ts | 路径与分支 | 4 | E-11-06 |
| lib/recipe-pipeline/generate/execution/consumers/TierReflectionConsumer.ts | AST 库存 | 4 |  |
| lib/recipe-pipeline/generate/execution/consumers/index.ts | AST 库存 | 6 |  |
| lib/recipe-pipeline/generate/execution/consumers/shared.ts | AST 库存 | 3 |  |
| lib/recipe-pipeline/generate/incremental/IncrementalRescanWorkflow.ts | 路径与分支 | 23 | E-12-01 · E-12-02 · E-12-03 · E-12-08 · E-12-04 · E-12-09 · E-12-05 · E-J2-02 · E-J2-03 · E-J2-04 · E-J2-05 · E-OBJECTS-08 · E-STORY-10 |
| lib/recipe-pipeline/generate/incremental/RescanCoverageLedgerWriter.ts | 路径与分支 | 5 | E-OBJECTS-08 |
| lib/recipe-pipeline/generate/incremental/RescanMiningPlanArgs.ts | AST 库存 | 4 |  |
| lib/recipe-pipeline/generate/runtime/GenerateEfficiency.ts | AST 库存 | 1 |  |
| lib/recipe-pipeline/generate/runtime/GenerateEventEmitter.ts | 路径与分支 | 2 | E-02-08 · E-13-02 |
| lib/recipe-pipeline/generate/runtime/GenerateRefine.ts | AST 库存 | 3 |  |
| lib/recipe-pipeline/generate/runtime/GenerateTaskManager.ts | 路径与分支 | 5 | E-02-08 · E-19-06 · E-19-03 · E-19-10 · E-J5-03 · E-J5-06 · E-OBJECTS-03 |
| lib/recipe-pipeline/generate/runtime/UiStartupTasks.ts | 路径与分支 | 5 | E-J1-07 · E-J1-08 |
| lib/recipe-pipeline/generate/runtime/envelope.ts | AST 库存 | 1 |  |
| lib/recipe-pipeline/generate/runtime/generate-event-types.ts | AST 库存 | 5 |  |
| lib/recipe-pipeline/generate/skill-delivery/SkillCompletionCapability.ts | AST 库存 | 11 |  |
| lib/recipe-pipeline/generate/skill-delivery/SkillConsumer.ts | AST 库存 | 6 |  |
| lib/recipe-pipeline/generate/strict/PublicRouteCas.ts | 路径与分支 | 4 | E-22-04 · E-22-06 · E-22-07 |
| lib/recipe-pipeline/generate/strict/StrictAnalysisRuntime.ts | AST 库存 | 10 |  |
| lib/recipe-pipeline/generate/strict/StrictAuthorization.ts | AST 库存 | 7 |  |
| lib/recipe-pipeline/generate/strict/StrictColdStartOrchestrator.ts | 路径与分支 | 25 | E-22-01 · E-22-02 · E-22-03 · E-22-04 · E-22-06 · E-22-05 · E-22-08 · E-PRINCIPLES-04 |
| lib/recipe-pipeline/generate/strict/StrictDispositionReviewRuntime.ts | AST 库存 | 3 |  |
| lib/recipe-pipeline/generate/strict/StrictExternalSetupRecovery.ts | AST 库存 | 11 |  |
| lib/recipe-pipeline/generate/strict/StrictFactExecutionRuntime.ts | AST 库存 | 5 |  |
| lib/recipe-pipeline/generate/strict/StrictFinalizationRuntime.ts | AST 库存 | 17 |  |
| lib/recipe-pipeline/generate/strict/StrictPlanningRuntime.ts | AST 库存 | 6 |  |
| lib/recipe-pipeline/generate/strict/StrictPrivateCorpusRuntime.ts | 路径与分支 | 20 | E-22-02 · E-22-03 |
| lib/recipe-pipeline/generate/strict/StrictProductionContracts.ts | 路径与分支 | 1 | E-10-07 |
| lib/recipe-pipeline/generate/strict/StrictProductionJournal.ts | 路径与分支 | 4 | E-22-03 |
| lib/recipe-pipeline/generate/strict/StrictResetProtocol.ts | AST 库存 | 4 |  |
| lib/recipe-pipeline/generate/strict/StrictRuntimeArtifacts.ts | AST 库存 | 8 |  |
| lib/recipe-pipeline/generate/wiki/WikiGenerator.ts | AST 库存 | 9 |  |
| lib/recipe-pipeline/generate/wiki/WikiRenderers.ts | AST 库存 | 5 |  |
| lib/recipe-pipeline/generate/wiki/WikiTypes.ts | AST 库存 | 0 |  |
| lib/recipe-pipeline/generate/wiki/WikiUtils.ts | AST 库存 | 6 |  |
| lib/recipe-pipeline/plan/PlanSelectionGate.ts | 路径与分支 | 11 | E-09-03 · E-10-01 · E-10-02 · E-10-03 · E-J1-03 · E-J1-04 · E-OBJECTS-10 · E-STORY-02 · E-STORY-03 |
| lib/recipe-pipeline/plan/README.md | 库存与摘要 | 0 |  |
| lib/recipe-pipeline/sustain/KnowledgeRescanWorkflow.ts | AST 库存 | 2 |  |
| lib/recipe-pipeline/sustain/ProduceSessionPlan.ts | AST 库存 | 1 |  |
| lib/recipe-pipeline/sustain/README.md | 库存与摘要 | 0 |  |
| lib/recipe-pipeline/sustain/driftBaseline.ts | AST 库存 | 2 |  |
| lib/recipe-pipeline/sustain/evolution/DaemonFileChangeCollector.ts | AST 库存 | 8 |  |
| lib/recipe-pipeline/sustain/evolution/EvolutionMaintenanceSweep.ts | AST 库存 | 2 |  |
| lib/recipe-pipeline/sustain/evolution/InProcessFileChangeHandler.ts | AST 库存 | 7 |  |
| lib/repository/AuditRepository.ts | AST 库存 | 1 |  |
| lib/sandbox/SandboxEnvironment.ts | AST 库存 | 1 |  |
| lib/sandbox/SandboxExecutor.ts | 路径与分支 | 11 | E-18-02 · E-18-03 · E-18-04 · E-18-05 |
| lib/sandbox/SandboxNetworkProxy.ts | AST 库存 | 3 |  |
| lib/sandbox/SandboxPolicy.ts | 路径与分支 | 3 | E-18-01 · E-18-03 |
| lib/sandbox/SandboxProbe.ts | 路径与分支 | 2 | E-18-03 |
| lib/sandbox/SandboxViolationParser.ts | AST 库存 | 0 |  |
| lib/sandbox/SeatbeltProfileBuilder.ts | AST 库存 | 1 |  |
| lib/service/FileChangeDispatcher.ts | AST 库存 | 2 |  |
| lib/service/cleanup/CleanupService.ts | 路径与分支 | 7 | E-11-01 · E-11-02 · E-12-01 · E-12-07 |
| lib/service/module/ModuleService.ts | 路径与分支 | 10 | E-09-07 |
| lib/service/semantic-review/StrictSemanticReviewRuntimeFactory.ts | AST 库存 | 10 |  |
| lib/service/skills/SkillFileService.ts | AST 库存 | 8 |  |
| lib/service/skills/SkillHooks.ts | AST 库存 | 7 |  |
| lib/service/skills/types.ts | AST 库存 | 0 |  |
| lib/service/vector/ContextualEnricher.ts | AST 库存 | 2 |  |
| lib/service/vector/ProfiledVectorService.ts | AST 库存 | 3 |  |
| lib/service/vector/RecipeVectorGenerationRuntime.ts | AST 库存 | 5 |  |
| lib/shared/ModuleMiningEvidence.ts | AST 库存 | 1 |  |
| lib/shared/knowledge-write-receipt.ts | 路径与分支 | 1 | E-14-04 · E-15-02 · E-15-03 · E-22-03 · E-J3-05 |
| lib/shared/package-assets.ts | AST 库存 | 4 |  |
| lib/shared/schemas/http-requests.ts | 路径与分支 | 1 | E-14-07 · E-14-09 · E-15-01 · E-16-03 · E-16-08 · E-17-01 · E-17-06 · E-17-08 |
| lib/shared/search-filters.ts | 路径与分支 | 0 | E-16-03 |
| lib/shared/semantic-taxonomy.ts | AST 库存 | 0 |  |
| lib/tools/KnowledgeServiceAdapter.ts | AST 库存 | 6 |  |
| lib/tools/ProjectGraphPorts.ts | AST 库存 | 3 |  |
| lib/tools/ToolContextFactory.ts | 路径与分支 | 7 | E-18-01 · E-18-04 · E-18-05 · E-STORY-05 |
| lib/tools/ToolScopeResources.ts | AST 库存 | 3 |  |
| lib/tools/adapters/DashboardOperations.ts | AST 库存 | 8 |  |
| lib/tools/adapters/SkillCapabilities.ts | AST 库存 | 1 |  |
| lib/types/agent.d.ts | AST 库存 | 0 |  |
| lib/types/common.d.ts | AST 库存 | 0 |  |
| lib/types/database.ts | AST 库存 | 2 |  |
| lib/types/generate.d.ts | AST 库存 | 0 |  |
| lib/types/global.d.ts | AST 库存 | 0 |  |
| lib/types/guard.d.ts | AST 库存 | 0 |  |
| lib/types/handler-runtime.ts | AST 库存 | 1 |  |
| package-lock.json | 库存与摘要 | 0 |  |
| package.json | 路径与分支 | 0 | E-01-05 · E-01-06 · E-20-01 · E-20-04 · E-20-07 |
| resources/openChrome.applescript | 库存与摘要 | 0 |  |
| scripts/bench-real-projects.mts | AST 库存 | 3 |  |
| scripts/build-dashboard.mjs | 路径与分支 | 5 | E-01-03 · E-20-02 |
| scripts/check-shared-asset-drift.mjs | 路径与分支 | 3 | E-01-04 · E-01-06 |
| scripts/check-space-edges.mjs | AST 库存 | 4 |  |
| scripts/clean-dist.mjs | AST 库存 | 2 |  |
| scripts/codemod-rename.mjs | AST 库存 | 5 |  |
| scripts/collect-test-project-stats.mts | AST 库存 | 3 |  |
| scripts/core-source-command.mjs | 路径与分支 | 3 | E-20-01 |
| scripts/dashboard-artifact-metadata.mjs | 路径与分支 | 5 | E-20-02 · E-20-06 |
| scripts/dev-link.mjs | 路径与分支 | 4 | E-20-01 · E-20-05 |
| scripts/generate-dashboard-types.ts | AST 库存 | 6 |  |
| scripts/lint-agent-extraction-boundary.mjs | AST 库存 | 3 |  |
| scripts/lint-doctrine.mjs | AST 库存 | 4 |  |
| scripts/lint-layer-contract.mjs | AST 库存 | 4 |  |
| scripts/lint-naming.mjs | AST 库存 | 4 |  |
| scripts/lint-repo-boundary.mjs | AST 库存 | 3 |  |
| scripts/postbuild.mjs | 路径与分支 | 2 | E-20-07 |
| scripts/prepare-publish-staging.mjs | 路径与分支 | 4 | E-20-03 · E-20-04 |
| scripts/probe-decision-register-route.mjs | AST 库存 | 7 |  |
| scripts/release.ts | AST 库存 | 7 |  |
| scripts/smoke-multi-project-control.mjs | AST 库存 | 5 |  |
| scripts/verify-context-api.ts | AST 库存 | 2 |  |
| scripts/verify-release-package-boundary.mjs | 路径与分支 | 3 | E-20-06 |
| scripts/workspace-source.mjs | 路径与分支 | 2 | E-20-01 |
| skills/alembic-create/SKILL.md | 库存与摘要 | 0 |  |
| skills/alembic-devdocs/SKILL.md | 库存与摘要 | 0 |  |
| skills/alembic-guard/SKILL.md | 库存与摘要 | 0 |  |
| skills/alembic-recipes/SKILL.md | 库存与摘要 | 0 |  |
| skills/alembic-structure/SKILL.md | 库存与摘要 | 0 |  |
| templates/constitution.yaml | 库存与摘要 | 0 |  |
| templates/instructions/agent-static.md | 库存与摘要 | 0 |  |
| templates/instructions/conventions.md | 库存与摘要 | 0 |  |
| templates/recipes-setup/README.md | 库存与摘要 | 0 |  |
| templates/recipes-setup/_template.md | 库存与摘要 | 0 |  |
| templates/recipes-setup/example.md | 库存与摘要 | 0 |  |
| templates/recipes-setup/seed-error-handling.md | 库存与摘要 | 0 |  |
| templates/recipes-setup/seed-naming-convention.md | 库存与摘要 | 0 |  |
| templates/recipes-setup/seed-thread-safety.md | 库存与摘要 | 0 |  |
| test/e2e/FullPipeline.test.ts | 断言与用例 | 2 | E-21-06 |
| test/fixtures/factory.ts | AST 库存 | 6 |  |
| test/fixtures/real-project-bench.json | 库存与摘要 | 0 |  |
| test/helpers/RuntimeArtifactManifestFixture.ts | AST 库存 | 5 |  |
| test/helpers/express.ts | AST 库存 | 1 |  |
| test/integration/AgentState.test.ts | AST 库存 | 1 |  |
| test/integration/Concurrency.test.ts | AST 库存 | 1 |  |
| test/integration/DomainLifecycle.test.ts | AST 库存 | 1 |  |
| test/integration/DrizzleORM.test.ts | AST 库存 | 2 |  |
| test/integration/EventBus.test.ts | AST 库存 | 1 |  |
| test/integration/FullFlow.test.ts | AST 库存 | 1 |  |
| test/integration/GatewayChain.test.ts | AST 库存 | 1 |  |
| test/integration/GenerateLifecycle.test.ts | 断言与用例 | 5 | E-02-01 · E-02-02 · E-03-04 · E-J1-02 |
| test/integration/GoSupport.test.ts | AST 库存 | 7 |  |
| test/integration/GuardCheck.test.ts | 断言与用例 | 2 | E-OVERVIEW-05 |
| test/integration/GuardImmuneSystem.test.ts | AST 库存 | 3 |  |
| test/integration/GuardServiceFlow.test.ts | 断言与用例 | 8 | E-17-04 |
| test/integration/HttpApi.test.ts | AST 库存 | 9 |  |
| test/integration/IndexingPipeline.test.ts | AST 库存 | 4 |  |
| test/integration/KnowledgeCRUD.test.ts | AST 库存 | 4 |  |
| test/integration/KnowledgeGovernance.test.ts | AST 库存 | 2 |  |
| test/integration/LlmConnectivity.test.ts | AST 库存 | 2 |  |
| test/integration/MemoryCoordinator.test.ts | AST 库存 | 1 |  |
| test/integration/SandboxExecution.test.ts | 断言与用例 | 7 | E-18-02 · E-18-03 · E-18-04 |
| test/integration/SearchPipeline.test.ts | 断言与用例 | 3 | E-21-02 · E-J3-04 · E-STORY-08 |
| test/integration/ServiceContainer.test.ts | 断言与用例 | 3 | E-01-02 · E-02-03 · E-02-04 · E-04-02 · E-04-03 · E-04-04 · E-06-01 |
| test/integration/ShutdownCoordinator.test.ts | 断言与用例 | 2 | E-06-09 |
| test/integration/SignalIntegration.test.ts | AST 库存 | 5 |  |
| test/integration/SourceResolver.test.ts | AST 库存 | 3 |  |
| test/integration/StrictRecipePipelineFacade.integration.test.ts | 断言与用例 | 24 | E-22-01 · E-22-02 · E-22-03 · E-22-05 · E-22-08 · 22/cas/1 · E-PRINCIPLES-04 |
| test/integration/TaskGuardApi.test.ts | 断言与用例 | 4 | E-17-03 · E-17-06 |
| test/integration/ValidateMiddleware.test.ts | 断言与用例 | 4 | E-07-02 · E-07-06 · E-J4-01 |
| test/integration/ZodSchemas.test.ts | 断言与用例 | 2 | E-16-08 · E-17-01 |
| test/integration/cross-module/GuardImmuneWiring.test.ts | AST 库存 | 6 |  |
| test/integration/cross-module/SignalBusWiring.test.ts | AST 库存 | 2 |  |
| test/setup.ts | AST 库存 | 3 |  |
| test/tsconfig.json | 库存与摘要 | 0 |  |
| test/unit/AgentModuleBoundaries.test.ts | AST 库存 | 4 |  |
| test/unit/AgentProfileCompiler.test.ts | AST 库存 | 3 |  |
| test/unit/AgentPublicSurfaceSmoke.test.ts | AST 库存 | 7 |  |
| test/unit/AgentRunCoordinator.test.ts | AST 库存 | 2 |  |
| test/unit/AgentService.test.ts | AST 库存 | 3 |  |
| test/unit/AgentTaskHandlers.test.ts | AST 库存 | 3 |  |
| test/unit/AiDimensionFinalizer.test.ts | 断言与用例 | 5 | E-13-09 · E-J5-06 |
| test/unit/AiDimensionSessionRunner.test.ts | AST 库存 | 2 |  |
| test/unit/AiProviderExtractJSON.test.ts | AST 库存 | 1 |  |
| test/unit/AiRouteDirectTool.test.ts | AST 库存 | 4 |  |
| test/unit/AiRuntimeMockRemoval.test.ts | AST 库存 | 3 |  |
| test/unit/AiScanRecipeProductionBoundary.test.ts | AST 库存 | 5 |  |
| test/unit/AlembicProviderContracts.test.ts | AST 库存 | 6 |  |
| test/unit/Ao4GateFloor.test.ts | AST 库存 | 7 |  |
| test/unit/Ao4NegativeSuites.test.ts | AST 库存 | 11 |  |
| test/unit/AuditEmission-MissionBriefing.test.ts | AST 库存 | 6 |  |
| test/unit/AuditLogger.test.ts | AST 库存 | 5 |  |
| test/unit/BootstrapRuntimeSettings.test.ts | 断言与用例 | 6 | E-03-05 |
| test/unit/BootstrapStatusClassification.test.ts | 断言与用例 | 2 | E-19-06 · E-19-07 · 19/partial/2 · E-PRINCIPLES-05 |
| test/unit/BootstrapStrictShutdown.test.ts | AST 库存 | 2 |  |
| test/unit/CacheCoordinator.test.ts | 断言与用例 | 2 | E-04-07 |
| test/unit/CleanupService.test.ts | 断言与用例 | 5 | E-11-01 · E-11-02 · E-12-07 · E-J2-01 |
| test/unit/CliAo4.test.ts | 断言与用例 | 4 | E-01-05 · E-20-07 · E-OVERVIEW-01 |
| test/unit/ColdStartPlanSelection.test.ts | 断言与用例 | 6 | E-11-04 |
| test/unit/CommandsFileRoutesAo3.test.ts | AST 库存 | 7 |  |
| test/unit/ConsolidatedProposal.test.ts | AST 库存 | 7 |  |
| test/unit/ContentImpactAnalyzer.test.ts | AST 库存 | 2 |  |
| test/unit/ContextualEnricher.test.ts | AST 库存 | 3 |  |
| test/unit/CorePublicSurfaceSmoke.test.ts | AST 库存 | 10 |  |
| test/unit/DaemonCapabilities.test.ts | AST 库存 | 5 |  |
| test/unit/DaemonFileChangeCollector.test.ts | AST 库存 | 8 |  |
| test/unit/DaemonHealthRoute.test.ts | 断言与用例 | 4 | E-06-03 |
| test/unit/DaemonJobRunner.test.ts | 断言与用例 | 12 | E-06-02 · E-07-03 · E-08-06 · E-19-03 · E-19-08 · E-19-04 · E-J5-03 · E-J5-04 |
| test/unit/DaemonJobRunnerPlanGate.test.ts | 断言与用例 | 14 | E-07-07 · E-09-03 · E-10-01 · E-10-02 · E-10-03 · E-10-04 · E-10-08 · E-10-09 · E-10-05 · 10/mining/1 · E-19-01 · E-19-05 · E-19-02 · E-19-09 · E-J1-03 · E-OBJECTS-02 · E-OBJECTS-09 · E-OBJECTS-10 · E-STORY-03 |
| test/unit/DaemonSupervisor.test.ts | 断言与用例 | 10 | E-06-04 · E-06-06 · E-06-07 · E-06-08 · 06/daemon/4 |
| test/unit/DashboardApiTypesDrift.test.ts | AST 库存 | 4 |  |
| test/unit/DcrSurfaceDeletes.test.ts | AST 库存 | 5 |  |
| test/unit/DeclaredEffects.test.ts | AST 库存 | 6 |  |
| test/unit/DimensionRestoreState.test.ts | AST 库存 | 10 |  |
| test/unit/EmbeddingConfigurationRoute.test.ts | AST 库存 | 10 |  |
| test/unit/EmbeddingIsolation.test.ts | 断言与用例 | 11 | E-04-05 · E-04-06 |
| test/unit/EmbeddingProvider.test.ts | AST 库存 | 2 |  |
| test/unit/Errors.test.ts | AST 库存 | 1 |  |
| test/unit/EvolutionMaintenanceSweep.test.ts | AST 库存 | 4 |  |
| test/unit/ExitController.test.ts | AST 库存 | 3 |  |
| test/unit/FieldWeightedScorer.test.ts | AST 库存 | 2 |  |
| test/unit/FileChangesRoute.test.ts | AST 库存 | 11 |  |
| test/unit/Gateway.test.ts | AST 库存 | 7 |  |
| test/unit/GatewayActionRegistryRecipeBoundary.test.ts | AST 库存 | 3 |  |
| test/unit/GenerateDimensionAdmission.test.ts | AST 库存 | 10 |  |
| test/unit/GenerateDimensionConsumer.test.ts | 断言与用例 | 6 | E-13-05 · E-J5-02 · E-OBJECTS-04 · E-STORY-06 |
| test/unit/GenerateDimensionRuntimeBuilder.test.ts | AST 库存 | 8 |  |
| test/unit/GenerateEventEmitter.test.ts | 断言与用例 | 2 | E-02-08 · E-13-02 |
| test/unit/GenerateInputBuilder.test.ts | AST 库存 | 4 |  |
| test/unit/GenerateProcessEvents.test.ts | AST 库存 | 5 |  |
| test/unit/GenerateProjection.test.ts | 断言与用例 | 5 | E-13-08 · 13/ai/3 · E-J5-01 · E-J5-05 |
| test/unit/GenerateRescanState.test.ts | AST 库存 | 3 |  |
| test/unit/GenerateRuntimeInitializer.test.ts | AST 库存 | 8 |  |
| test/unit/GenerateSessionConsumer.test.ts | 断言与用例 | 4 | E-13-04 · E-OVERVIEW-04 · E-STORY-04 |
| test/unit/GenerateSessionExecutionBuilder.test.ts | 断言与用例 | 4 | E-13-06 · E-13-03 · E-13-07 |
| test/unit/GenerateSessionInputBuilder.test.ts | AST 库存 | 3 |  |
| test/unit/GenerateSkillConsumer.test.ts | AST 库存 | 5 |  |
| test/unit/GenerateTaskManager.test.ts | 断言与用例 | 2 | 02/wait/2 · E-OBJECTS-03 |
| test/unit/GenerateTerminalToolset.test.ts | AST 库存 | 2 |  |
| test/unit/GenerateTierReflectionConsumer.test.ts | AST 库存 | 3 |  |
| test/unit/GenerateWorkflow.test.ts | 断言与用例 | 6 | E-02-05 · E-02-06 · E-02-07 · E-11-05 · E-12-05 · E-J2-03 |
| test/unit/GuardModuleFileFirst.test.ts | 断言与用例 | 11 | E-17-02 · E-17-05 · E-17-08 · E-21-03 · E-21-04 · E-21-05 · E-STORY-09 |
| test/unit/HttpRouteValidationAo1.test.ts | AST 库存 | 10 |  |
| test/unit/InProcessFileChangeHandler.test.ts | AST 库存 | 4 |  |
| test/unit/InsightProducerPrompt.test.ts | AST 库存 | 2 |  |
| test/unit/JobProcessEventRecorder.test.ts | 断言与用例 | 2 | E-08-01 · E-08-02 |
| test/unit/JobsRoute.test.ts | 断言与用例 | 9 | E-07-05 · E-08-04 · E-08-05 · E-08-07 · E-08-08 · E-19-10 · E-J4-03 · E-J4-04 · E-J4-06 · E-J4-07 · E-J4-08 · E-J4-05 · E-PRINCIPLES-06 |
| test/unit/KnowledgeModuleEvolutionWiring.test.ts | AST 库存 | 3 |  |
| test/unit/KnowledgeModuleFileFirst.test.ts | 断言与用例 | 13 | E-01-01 · E-15-01 · E-15-05 · E-21-01 · E-OBJECTS-06 · E-OVERVIEW-03 |
| test/unit/KnowledgeRescanCoverageLedgerWrite.test.ts | 断言与用例 | 5 | E-OBJECTS-08 |
| test/unit/KnowledgeRescanIntent.test.ts | 断言与用例 | 2 | E-12-01 · E-J2-02 |
| test/unit/KnowledgeRescanPlan.test.ts | 断言与用例 | 4 | E-12-08 · E-12-04 · E-J2-04 · E-STORY-10 |
| test/unit/KnowledgeRescanProduceSessionRoute.test.ts | AST 库存 | 3 |  |
| test/unit/KnowledgeRouteEntrypointSafetyAo3.test.ts | 断言与用例 | 3 | E-14-01 · E-14-02 · E-14-03 · E-14-05 · E-14-06 · E-16-01 · E-16-02 · E-J3-01 · E-J3-02 · E-J3-03 · E-J3-06 · E-OVERVIEW-02 · E-STORY-07 |
| test/unit/KnowledgeServiceAdapter.test.ts | AST 库存 | 15 |  |
| test/unit/KnowledgeWriteReceiptBoundary.test.ts | 断言与用例 | 4 | E-14-04 · E-14-07 · E-14-08 · E-14-09 · E-15-02 · E-15-03 · E-15-04 · E-15-06 · E-J3-05 · E-PRINCIPLES-02 |
| test/unit/LaunchdAutostart.test.ts | AST 库存 | 5 |  |
| test/unit/LlmRegistryAndGuard.test.ts | AST 库存 | 3 |  |
| test/unit/MainToolAvailability.test.ts | AST 库存 | 9 |  |
| test/unit/McpShadowSchemaBoundary.test.ts | AST 库存 | 3 |  |
| test/unit/ModuleMiningSelection.test.ts | AST 库存 | 3 |  |
| test/unit/ModuleScanExistingIdClosure.test.ts | AST 库存 | 8 |  |
| test/unit/ModulesScanStream.test.ts | AST 库存 | 4 |  |
| test/unit/Mt3UsageErrorHardening.test.ts | AST 库存 | 2 |  |
| test/unit/PanoramaCgeContract.test.ts | AST 库存 | 2 |  |
| test/unit/PanoramaEndpointFacts.test.ts | AST 库存 | 6 |  |
| test/unit/PanoramaEndpointView.test.ts | AST 库存 | 5 |  |
| test/unit/PanoramaRoute.test.ts | AST 库存 | 8 |  |
| test/unit/PanoramaSurfaceDeletes.test.ts | AST 库存 | 4 |  |
| test/unit/PcvStageNodeMap.test.ts | AST 库存 | 3 |  |
| test/unit/PipelineStrategy.test.ts | AST 库存 | 3 |  |
| test/unit/PresentationGaps.test.ts | AST 库存 | 3 |  |
| test/unit/PresentationRoutes.test.ts | AST 库存 | 4 |  |
| test/unit/ProjectContextCertifiedAdapters.test.ts | 断言与用例 | 20 | E-09-01 · E-09-02 · E-09-04 · E-09-06 · E-09-07 · E-09-08 · E-J1-04 · E-OBJECTS-01 · E-STORY-02 |
| test/unit/ProjectContextConsumerFacts.test.ts | AST 库存 | 7 |  |
| test/unit/ProjectContextWorkflowFacts.test.ts | AST 库存 | 21 |  |
| test/unit/ProjectGraphPorts.test.ts | AST 库存 | 18 |  |
| test/unit/ProjectPaths.test.ts | AST 库存 | 3 |  |
| test/unit/ProjectRuntimeControl.test.ts | 断言与用例 | 8 | E-J1-06 · E-J6-01 · E-J6-06 · E-J6-02 · E-J6-03 · E-J6-04 · E-J6-05 · E-J6-08 · j6/switch/3 · E-PRINCIPLES-01 |
| test/unit/ProjectScopeAnalysis.test.ts | 断言与用例 | 14 | E-09-05 |
| test/unit/ProjectScopeRegistry.test.ts | 断言与用例 | 9 | E-05-01 · E-05-07 · E-OBJECTS-07 · E-STORY-01 |
| test/unit/ProjectScopeRouteAo4.test.ts | AST 库存 | 6 |  |
| test/unit/ProjectsRoute.test.ts | 断言与用例 | 8 | E-J6-07 |
| test/unit/ProposalExecutor.test.ts | AST 库存 | 4 |  |
| test/unit/ProposalGateway.test.ts | AST 库存 | 3 |  |
| test/unit/RealtimeDeliveryContract.test.ts | 断言与用例 | 3 | E-08-03 |
| test/unit/RecipeGenerationCommands.test.ts | AST 库存 | 3 |  |
| test/unit/RecipePipelineFacadeStrict.test.ts | 断言与用例 | 4 | E-10-06 · E-10-07 |
| test/unit/RecipeProductionBoundaryStatic.test.ts | AST 库存 | 4 |  |
| test/unit/RecipeVectorGenerationConsumer.test.ts | 断言与用例 | 3 | E-11-07 |
| test/unit/RecipeVectorGenerationRuntime.test.ts | AST 库存 | 9 |  |
| test/unit/RedundancyAnalyzer.test.ts | AST 库存 | 2 |  |
| test/unit/ResidentServiceBoundary.test.ts | AST 库存 | 3 |  |
| test/unit/RuntimeArtifactLoadReceipt.test.ts | AST 库存 | 7 |  |
| test/unit/RuntimeConfigLoadReceipt.test.ts | AST 库存 | 8 |  |
| test/unit/SandboxEnvironment.test.ts | AST 库存 | 3 |  |
| test/unit/SandboxNetworkProxy.test.ts | AST 库存 | 4 |  |
| test/unit/SandboxPolicy.test.ts | 断言与用例 | 2 | E-18-01 |
| test/unit/SandboxProbe.test.ts | AST 库存 | 2 |  |
| test/unit/SandboxViolationParser.test.ts | AST 库存 | 2 |  |
| test/unit/SearchRouteTelemetry.test.ts | 断言与用例 | 3 | E-16-03 · E-16-04 · E-16-05 · E-16-07 · E-J3-08 · E-PRINCIPLES-03 |
| test/unit/SeatbeltProfileBuilder.test.ts | AST 库存 | 3 |  |
| test/unit/SemanticMemoryCompletionStep.test.ts | AST 库存 | 3 |  |
| test/unit/SemanticReviewTrustStore.test.ts | AST 库存 | 7 |  |
| test/unit/SemanticTaxonomy.test.ts | AST 库存 | 2 |  |
| test/unit/SetupService.test.ts | 断言与用例 | 8 | E-05-02 · E-05-03 · E-05-04 · E-05-05 · E-05-06 |
| test/unit/SourceRefSyncConsumer.test.ts | 断言与用例 | 3 | E-11-06 |
| test/unit/StrictAuthorization.test.ts | AST 库存 | 7 |  |
| test/unit/StrictChainIntegrityStatic.test.ts | AST 库存 | 3 |  |
| test/unit/StrictDaemonQuiesce.test.ts | AST 库存 | 6 |  |
| test/unit/StrictExternalSetupRecovery.test.ts | 断言与用例 | 19 | E-03-02 · 03/startup/0 |
| test/unit/StrictPlanningRuntime.test.ts | AST 库存 | 3 |  |
| test/unit/StrictPreparedPersistenceRecovery.test.ts | AST 库存 | 2 |  |
| test/unit/StrictPrivateCorpusRevisionIsolation.test.ts | AST 库存 | 11 |  |
| test/unit/StrictProductionBoundaryStatic.test.ts | 断言与用例 | 3 | E-03-01 · E-03-06 · E-03-03 |
| test/unit/StrictProductionJournal.test.ts | AST 库存 | 7 |  |
| test/unit/StrictResetAndPublicCas.test.ts | 断言与用例 | 10 | E-22-04 · E-22-06 · E-22-07 |
| test/unit/StrictSealedCorpusVerification.test.ts | AST 库存 | 12 |  |
| test/unit/StrictSemanticReviewRuntimeFactoryContract.test.ts | AST 库存 | 3 |  |
| test/unit/StrictServingSnapshotValidation.test.ts | AST 库存 | 6 |  |
| test/unit/SystemRunContextFactory.test.ts | AST 库存 | 2 |  |
| test/unit/TestMode.test.ts | AST 库存 | 2 |  |
| test/unit/ToolContextFactory.test.ts | 断言与用例 | 4 | E-18-05 |
| test/unit/ToolContextScope.test.ts | AST 库存 | 8 |  |
| test/unit/ToolExecutionPipeline.test.ts | AST 库存 | 2 |  |
| test/unit/UiStartupRecipeGeneration.test.ts | 断言与用例 | 2 | E-J1-07 · E-J1-08 |
| test/unit/UncertaintyCollector.test.ts | AST 库存 | 2 |  |
| test/unit/V2ToolSystem.test.ts | 断言与用例 | 5 | E-STORY-05 |
| test/unit/VectorPipeline.test.ts | AST 库存 | 5 |  |
| test/unit/WikiGenerator.test.ts | AST 库存 | 6 |  |
| test/unit/WorkflowCompletionFinalizer.test.ts | AST 库存 | 6 |  |
| test/unit/WorkflowNamingBoundary.test.ts | AST 库存 | 3 |  |
| test/unit/WorkflowResultPersistence.test.ts | AST 库存 | 7 |  |
| test/unit/WorkflowSkillCompletionCapability.test.ts | AST 库存 | 6 |  |
| test/unit/WorkflowTypes.test.ts | AST 库存 | 2 |  |
| test/unit/computeAnalystBudget.test.ts | AST 库存 | 2 |  |
| test/unit/evolution-agent-prompt.test.ts | AST 库存 | 2 |  |
| test/unit/knowledge-manage-evolution.test.ts | AST 库存 | 2 |  |
| test/unit/lifecycle-supervisor.test.ts | AST 库存 | 2 |  |
| tsconfig.json | 库存与摘要 | 0 |  |
| vitest.config.ts | AST 库存 | 1 |  |
| vitest.coverage.config.ts | AST 库存 | 1 |  |
| vitest.unit.codex.config.ts | AST 库存 | 2 |  |
| vitest.unit.config.ts | AST 库存 | 2 |  |
