import { createHash } from 'node:crypto';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createProjectDescriptor } from '@alembic/core';
import { readAlembicMigrationBundleManifest } from '@alembic/core/database';
import { RecipeProductionGateway } from '@alembic/core/knowledge';
import { ANATOMY_LENS_IDS } from '@alembic/core/plans';
import {
  assertSemanticDispositionReviewDurableAttestationV5,
  canonicalizeKnowledgeClustersV1,
  consumeMainSemanticDispositionReviewDurableAttestationV5,
  createAnalysisReviewContextHashV1,
  createKnowledgeDispositionReviewV1,
  createProductionActorIdentityV1,
  type FactQueryExecutionReceiptV1,
  type FinalExpandedMiningScheduleReceiptV1,
  hashKnowledgeClusterV1,
  hashKnowledgeDispositionProposalV1,
  type KnowledgeDispositionReviewV1,
  modelDeploymentHashV1,
  type ObservationPopulationV1,
  type StrictModelRouteV1,
} from '@alembic/core/production';
import { hashCanonicalJson } from '@alembic/core/project-context-foundation';
import { WorkspaceResolver } from '@alembic/core/workspace';
import Database from 'better-sqlite3';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createSemanticReviewTrustEnrollmentAuthorization } from '../../lib/infrastructure/config/SemanticReviewTrustStore.js';
import type { ServiceContainer } from '../../lib/injection/ServiceContainer.js';
import { resolveMainCertifiedProjectScopeHash } from '../../lib/project-facts/CertifiedProjectFactsRuntime.js';
import { resolveProjectScopeAnalysisContext } from '../../lib/project-scope/ProjectScopeAnalysis.js';
import { createMainStrictFactQueryFamiliesV1 } from '../../lib/recipe-pipeline/generate/strict/StrictFactExecutionRuntime.js';
import { buildStrictCandidateCoverage } from '../../lib/recipe-pipeline/generate/strict/StrictFinalizationRuntime.js';
import type { StrictIndependentReviewCheckpoint } from '../../lib/recipe-pipeline/generate/strict/StrictIndependentReviewCheckpoint.js';
import {
  STRICT_PRODUCTION_STATES_V1,
  StrictProductionJournal,
} from '../../lib/recipe-pipeline/generate/strict/StrictProductionJournal.js';
import { executeRecipePipelineJob } from '../../lib/recipe-pipeline/RecipePipelineFacade.js';
import { StrictModelExecutionFactory } from '../../lib/service/semantic-review/StrictModelExecution.js';
import { StrictSemanticReviewRuntimeFactory } from '../../lib/service/semantic-review/StrictSemanticReviewRuntimeFactory.js';
import { PACKAGE_ROOT } from '../../lib/shared/package-assets.js';
import { prepareRuntimeArtifactFixtures } from '../helpers/RuntimeArtifactManifestFixture.js';

const roots: string[] = [];

afterEach(() => disposeFixtures(roots));

async function disposeFixtures(ownedRoots: string[]) {
  await Promise.all(
    ownedRoots.splice(0).map(async (root) => {
      await makeTreeWritable(root);
      await fsp.rm(root, { force: true, recursive: true });
    })
  );
}

async function makeTreeWritable(root: string): Promise<void> {
  let stat: Awaited<ReturnType<typeof fsp.lstat>>;
  try {
    stat = await fsp.lstat(root);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return;
    }
    throw error;
  }
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    return;
  }
  await fsp.chmod(root, 0o700);
  for (const entry of await fsp.readdir(root, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.isSymbolicLink()) {
      await makeTreeWritable(path.join(root, entry.name));
    }
  }
}

let writeRuntimeFixture: Awaited<ReturnType<typeof prepareRuntimeArtifactFixtures>>;

describe('RecipePipelineFacade strict production integration', () => {
  beforeAll(async () => {
    // 同一套已安装构建只打包一次，不跨 worker 或跨运行保存。项目与知识库仍逐例创建。
    writeRuntimeFixture = await prepareRuntimeArtifactFixtures({
      loadedPackageRoots: {
        main: await fsp.realpath(PACKAGE_ROOT),
        core: await fsp.realpath(path.join(PACKAGE_ROOT, 'node_modules/@alembic/core')),
        agent: await fsp.realpath(path.join(PACKAGE_ROOT, 'node_modules/@alembic/agent')),
      },
    });
  });
  it('stops before content-ready when a real publish write loses its receipt', async () => {
    const fixture = await createFixture();
    const publish = RecipeProductionGateway.prototype.publish;
    const writtenIds: string[] = [];
    const droppedReceipt = vi
      .spyOn(RecipeProductionGateway.prototype, 'publish')
      .mockImplementation(async function (this: RecipeProductionGateway, id, context) {
        await publish.call(this, id, context); // 真 Core 写入成功，只有返回回执在受控边界丢失。
        writtenIds.push(id);
        return null;
      });
    try {
      await expect(executeFixture(fixture)).rejects.toMatchObject({
        code: 'KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE',
        retryable: false,
        details: {
          operation: 'publish',
          id: expect.any(String),
          writeState: 'unknown',
          requiresReadback: true,
        },
      });
      expect(droppedReceipt).toHaveBeenCalledOnce();
      const operationRoot = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run'
      );
      const checkpoint = await readJson(
        path.join(operationRoot, 'strict-production.checkpoint.json')
      );
      expect(checkpoint).not.toHaveProperty('privateCorpusContent');
      expect(checkpoint).not.toHaveProperty('privateCorpus');
      const journal = await fsp.readFile(
        path.join(operationRoot, 'strict-production.journal.jsonl'),
        'utf8'
      );
      expect(journal).not.toContain('CONTENT_READY_CORPUS_SEALED');
      expect(journal).not.toContain('PUBLIC_CAS_PREPARED');
      const init = await readJson(
        path.join(operationRoot, 'strict-private-revision-init-receipt.json')
      );
      const database = new Database(
        path.join(
          fixture.dataRoot,
          '.asd/context/recipe-runs/strict-integration-run/corpora',
          String(init.revisionId),
          '.asd/alembic.db'
        ),
        { readonly: true, fileMustExist: true }
      );
      try {
        expect(
          database
            .prepare('SELECT id, lifecycle FROM knowledge_entries WHERE id = ?')
            .get(writtenIds[0])
        ).toEqual({ id: writtenIds[0], lifecycle: 'active' });
      } finally {
        database.close();
      }
    } finally {
      droppedReceipt.mockRestore();
      fixture.database.close();
    }
  }, 30_000);

  it('runs the real Facade/Generate/ColdStart chain through one public CAS without network access', async () => {
    const fixture = await createFixture();
    try {
      const result = await executeFixture(fixture);

      expect(result).toMatchObject({
        mode: 'strict-production',
        status: 'FINALIZED',
        runtimeLoad: {
          artifactReceipt: {
            kind: 'RuntimeArtifactLoadReceiptV1',
            manifestHash: fixture.runtimeArtifactManifestHash,
            receiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
          },
          configReceipt: {
            kind: 'RuntimeConfigLoadReceiptV1',
            receiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
          },
        },
        asyncFill: false,
      });
      const operationRoot = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run'
      );
      const report = JSON.parse(
        await fsp.readFile(
          path.join(operationRoot, 'strict-production.runtime-report.json'),
          'utf8'
        )
      ) as Record<string, unknown>;
      expect(report).toMatchObject({
        mode: 'strict-production',
        status: 'FINALIZED',
        analysisHandle: {
          directFactCount: expect.any(Number),
          derivedFactCount: expect.any(Number),
          expressionSetCount: 1,
        },
        compatibility: {
          legacyColdStartChanged: false,
          incrementalRescan: 'typed-unreachable-from-strict-cold-start',
          legacyReaders: 'unchanged-not-consumed-by-strict-route',
          privateHooks: 'not-installed',
        },
      });
      expect(
        (report.analysisHandle as { directFactCount: number }).directFactCount
      ).toBeGreaterThan(0);
      expect(
        (report.analysisHandle as { derivedFactCount: number }).derivedFactCount
      ).toBeGreaterThan(0);
      expect(report).not.toHaveProperty('candidateHandle');
      expect(report).toHaveProperty('privateCorpusEvidence.servingSnapshotValidationHash');
      expect(JSON.stringify(report)).not.toContain(fixture.runtimeArtifactManifestPath);
      const journalBytes = await fsp.readFile(
        path.join(operationRoot, 'strict-production.journal.jsonl'),
        'utf8'
      );
      expect(journalBytes).not.toContain(fixture.runtimeArtifactManifestPath);
      const journalEntries = journalBytes
        .trim()
        .split('\n')
        .map(
          (row) =>
            JSON.parse(row) as {
              state: string;
              payload: Record<string, unknown>;
            }
        );
      const journal = journalEntries.map((entry) => entry.state);
      expect(journal.slice(-8)).toEqual([
        'G4_READY',
        'SERVING_RECONCILED',
        'FINAL_COVERAGE_BOUND',
        'SERVING_SNAPSHOT_VALIDATED',
        'SERVING_MANIFEST_READY',
        'PUBLIC_CAS_PREPARED',
        'PUBLIC_CAS_COMMITTED',
        'FINALIZED',
      ]);
      expect(journal).not.toContain('CANDIDATE_ORACLE_PASSED');
      expect(journal).toEqual(
        STRICT_PRODUCTION_STATES_V1.filter((state) => state !== 'PRISTINE_ABSENT')
      );
      const runtimeLoad = report.runtimeLoad as {
        artifactReceipt: { receiptHash: string };
        configReceipt: { configHash: string; receiptHash: string };
      };
      expect(
        journalEntries.find((entry) => entry.state === 'PC_F_ACCEPTED')?.payload
      ).toMatchObject({
        runtimeArtifactManifestHash: fixture.runtimeArtifactManifestHash,
        runtimeArtifactReceiptHash: runtimeLoad.artifactReceipt.receiptHash,
      });
      expect(journalEntries.find((entry) => entry.state === 'AUTHORIZED')?.payload).toMatchObject({
        runtimeConfigHash: runtimeLoad.configReceipt.configHash,
        runtimeConfigReceiptHash: runtimeLoad.configReceipt.receiptHash,
      });
      const checkpoint = JSON.parse(
        await fsp.readFile(path.join(operationRoot, 'strict-production.checkpoint.json'), 'utf8')
      ) as {
        schemaVersion?: number;
        analysis?: {
          expansionLedgerHeadHash: string;
          epoch: {
            currentAnalysisFixpointHash: string;
            dispositionReviews: KnowledgeDispositionReviewV1[];
            population: ObservationPopulationV1;
          };
          epochs: Array<{ population: { populationHash: string } }>;
          evidence: { entries: Array<{ relativePath: string }> };
          finalExpandedSchedule: {
            expansionReceiptHashes: string[];
            finalExpandedScheduleHash: string;
            obligationIds: string[];
          };
          factExecutionManifest: {
            manifestHash: string;
            verdict: string;
            failedObligationIds: string[];
            unknownObligationIds: string[];
          };
          factExecutionReceipts: Array<{
            obligationId: string;
            receiptHash: string;
            factFamilyId: string;
            fileExecutions: Array<{
              relativePath: string;
              status: string;
              truncated: boolean;
              continuation: unknown;
            }>;
          }>;
          fixpoint: {
            terminalObligations: unknown[];
            analysisReviewContextHash: string;
            fixpointHash: string;
            finalExpandedScheduleHash: string;
          };
        };
        privateCorpusContent?: {
          expressionTerminalRows: Array<{
            dispositionReview?: KnowledgeDispositionReviewV1;
            expressionId: string;
            recipeId: string | null;
            terminalFate: string;
            terminalReceiptId: string;
            terminalReceiptHash: string;
          }>;
          hypothesisExpressionSetReceipts: Array<{
            conservation: {
              authored: number;
              terminal: number;
              unresolved: number;
            };
            expressions: Array<{
              expressionId: string;
              terminalFate: string;
              terminalReceiptId: string;
              terminalReceiptHash: string;
            }>;
            receiptHash: string;
            terminalClosure: string;
          }>;
          readyMembers: Array<{ recipeId: string }>;
          revisionCheckpointReceipt: {
            runId: string;
            revisionId: string;
            analysisFixpointHash: string;
            configReceiptHash: string;
            runtimeReceiptHash: string;
            sqliteIntegrity: string;
            foreignKeyViolationCount: number;
            checkpointHash: string;
          };
        };
        candidateCoverage?: {
          cells: Array<{
            candidateDisposition: string;
            contentReadyRecipeIds: string[];
          }>;
        };
        finalization?: {
          servingSnapshotValidation?: {
            expansionLedgerHeadHash?: string;
            finalCodeFactGenerationManifestHash?: string;
            finalExpandedScheduleHash?: string;
            hypothesisExpressionSetManifestHash?: string;
            receiptHash?: string;
          };
          servingManifest?: {
            servingSnapshotValidationHash?: string;
            snapshotId?: string;
          };
          preparedPublicRoute?: {
            route: {
              expansionLedgerHeadHash?: string;
              finalCodeFactGenerationManifestHash?: string;
              finalExpandedScheduleHash?: string;
              hypothesisExpressionSetManifestHash?: string;
              snapshotId: string;
            };
          };
        };
      };
      expect(checkpoint.schemaVersion).toBe(2);
      if (!checkpoint.analysis) {
        throw new Error('Expected strict analysis checkpoint');
      }
      expect(checkpoint.analysis?.evidence.entries.map((entry) => entry.relativePath)).toEqual([
        'src/adapter.ts',
        'src/index.ts',
      ]);
      expect(checkpoint.analysis?.epochs).toHaveLength(1);
      expect(checkpoint.analysis?.epoch.currentAnalysisFixpointHash).toBe(
        checkpoint.analysis?.fixpoint.analysisReviewContextHash
      );
      expect(
        checkpoint.analysis?.epoch.dispositionReviews.every(
          (review) =>
            review.currentAnalysisFixpointHash ===
            checkpoint.analysis?.fixpoint.analysisReviewContextHash
        )
      ).toBe(true);
      expect(checkpoint.analysis?.epoch.population.denominator.expectedObligationIds).toEqual(
        checkpoint.analysis?.factExecutionReceipts
          .map((receipt) => receipt.obligationId)
          .sort((left, right) => left.localeCompare(right))
      );
      expect(checkpoint.analysis?.epoch.population.denominator.executionReceiptHashes).toEqual(
        [
          ...new Set(
            checkpoint.analysis?.factExecutionReceipts.map((receipt) => receipt.receiptHash)
          ),
        ].sort((left, right) => left.localeCompare(right))
      );
      expect(checkpoint.analysis?.factExecutionManifest).toMatchObject({
        verdict: 'passed',
        failedObligationIds: [],
        unknownObligationIds: [],
      });
      expect(
        checkpoint.analysis?.factExecutionReceipts.filter(
          (receipt) => receipt.factFamilyId === 'strict-counterexample'
        )
      ).toHaveLength(1);
      const fileExecutions =
        checkpoint.analysis?.factExecutionReceipts.flatMap((receipt) => receipt.fileExecutions) ??
        [];
      expect([...new Set(fileExecutions.map((execution) => execution.relativePath))]).toEqual([
        'src/adapter.ts',
        'src/index.ts',
      ]);
      expect(fileExecutions.every((execution) => execution.status === 'complete')).toBe(true);
      expect(fileExecutions.every((execution) => execution.truncated === false)).toBe(true);
      expect(fileExecutions.every((execution) => execution.continuation === null)).toBe(true);
      expect(checkpoint.analysis?.fixpoint.terminalObligations).toHaveLength(
        checkpoint.analysis?.factExecutionReceipts.length
      );
      const expansionReceiptHashes =
        checkpoint.analysis?.finalExpandedSchedule.expansionReceiptHashes ?? [];
      expect(expansionReceiptHashes).toHaveLength(1);
      expect(checkpoint.analysis?.expansionLedgerHeadHash).toBe(expansionReceiptHashes.at(-1));
      expect(checkpoint.analysis?.finalExpandedSchedule.obligationIds).toHaveLength(15);
      expect(checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash).toBe(
        checkpoint.analysis?.fixpoint.finalExpandedScheduleHash
      );
      expect(checkpoint.finalization?.servingSnapshotValidation?.expansionLedgerHeadHash).toBe(
        checkpoint.analysis?.expansionLedgerHeadHash
      );
      expect(checkpoint.finalization?.servingSnapshotValidation?.finalExpandedScheduleHash).toBe(
        checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash
      );
      expect(
        checkpoint.finalization?.servingSnapshotValidation?.finalCodeFactGenerationManifestHash
      ).toBe(checkpoint.analysis?.factExecutionManifest.manifestHash);
      expect(checkpoint.finalization?.preparedPublicRoute?.route.expansionLedgerHeadHash).toBe(
        checkpoint.analysis?.expansionLedgerHeadHash
      );
      expect(checkpoint.finalization?.preparedPublicRoute?.route.finalExpandedScheduleHash).toBe(
        checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash
      );
      expect(
        checkpoint.finalization?.preparedPublicRoute?.route.finalCodeFactGenerationManifestHash
      ).toBe(checkpoint.analysis?.factExecutionManifest.manifestHash);
      expect(report.analysisHandle).toMatchObject({
        expansionLedgerHeadHash: checkpoint.analysis?.expansionLedgerHeadHash,
        finalExpandedScheduleHash:
          checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash,
        finalCodeFactGenerationManifestHash:
          checkpoint.analysis?.factExecutionManifest.manifestHash,
      });
      const readyRecipeIds = new Set(
        checkpoint.privateCorpusContent?.readyMembers.map((member) => member.recipeId)
      );
      expect(checkpoint.privateCorpusContent?.expressionTerminalRows).toHaveLength(6);
      const terminalRows = checkpoint.privateCorpusContent?.expressionTerminalRows ?? [];
      const expressionSetReceipts =
        checkpoint.privateCorpusContent?.hypothesisExpressionSetReceipts ?? [];
      expect(expressionSetReceipts).toHaveLength(1);
      expect(expressionSetReceipts[0]).toMatchObject({
        conservation: {
          authored: 6,
          terminal: 6,
          unresolved: 0,
        },
        terminalClosure: 'expressed',
        receiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      expect(
        expressionSetReceipts[0]?.expressions.map((expression) => ({
          expressionId: expression.expressionId,
          terminalFate: expression.terminalFate,
          terminalReceiptId: expression.terminalReceiptId,
          terminalReceiptHash: expression.terminalReceiptHash,
        }))
      ).toEqual(
        terminalRows.map((row) => ({
          expressionId: row.expressionId,
          terminalFate: row.terminalFate,
          terminalReceiptId: row.terminalReceiptId,
          terminalReceiptHash: row.terminalReceiptHash,
        }))
      );
      expect(checkpoint.privateCorpusContent?.revisionCheckpointReceipt).toMatchObject({
        runId: 'strict-integration-run',
        revisionId: checkpoint.privateCorpusContent?.revisionCheckpointReceipt.revisionId,
        analysisFixpointHash: checkpoint.analysis?.fixpoint.fixpointHash,
        configReceiptHash: runtimeLoad.configReceipt.receiptHash,
        runtimeReceiptHash: runtimeLoad.artifactReceipt.receiptHash,
        sqliteIntegrity: 'ok',
        foreignKeyViolationCount: 0,
        checkpointHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      const expressionSetManifestHash = hashCanonicalJson(
        expressionSetReceipts.map((receipt) => receipt.receiptHash)
      );
      expect(
        checkpoint.finalization?.servingSnapshotValidation?.hypothesisExpressionSetManifestHash
      ).toBe(expressionSetManifestHash);
      expect(
        checkpoint.finalization?.preparedPublicRoute?.route.hypothesisExpressionSetManifestHash
      ).toBe(expressionSetManifestHash);
      expect(
        checkpoint.privateCorpusContent?.expressionTerminalRows.every(
          (row) =>
            row.terminalFate === 'content-ready' ||
            ((row.terminalFate === 'reviewed-merge' || row.terminalFate === 'reviewed-duplicate') &&
              row.recipeId !== null &&
              readyRecipeIds.has(row.recipeId))
        )
      ).toBe(true);
      expect(
        checkpoint.candidateCoverage?.cells.every(
          (cell) =>
            cell.candidateDisposition === 'covered-by-content-ready-candidate' &&
            cell.contentReadyRecipeIds.every((recipeId) => readyRecipeIds.has(recipeId))
        )
      ).toBe(true);
      expect(fixture.agentService.admissionNoWriteObserved).toBe(true);
      const independent = (
        checkpoint as unknown as { independentReviews: StrictIndependentReviewCheckpoint }
      ).independentReviews;
      expect(independent.records[0].decision.modelEvidence).toMatchObject({
        verdict: 'different',
        producer: { role: 'producer', servedModelId: 'fixture-writer-snapshot' },
        reviewer: { role: 'reviewer', servedModelId: 'fixture-reviewer-snapshot' },
      });
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(5);
      const semanticReviewCheckpoint = readRecord(readRecord(checkpoint as unknown).semanticReview);
      const semanticPolicy = readRecord(semanticReviewCheckpoint.policy);
      const semanticRecords = semanticReviewCheckpoint.records as Array<Record<string, unknown>>;
      expect(semanticReviewCheckpoint).toMatchObject({
        schemaVersion: 1,
        policyHash: semanticPolicy.policyHash,
        enrollmentHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
        manifestHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      expect(semanticPolicy).toMatchObject({
        schemaVersion: 3,
        signatureAlgorithm: 'Ed25519',
        policyHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      expect(semanticRecords).toHaveLength(5);
      expect(report.semanticReviewEvidence).toEqual({
        policyHash: semanticReviewCheckpoint.policyHash,
        manifestHash: semanticReviewCheckpoint.manifestHash,
        consumedRecordCount: 5,
        v5AttestationCount: 5,
        ledgerLoadCount: 5,
        witnessResolveCount: 5,
        providerInvocationCount: 5,
      });
      const expectedReceiptHashes = (
        checkpoint.analysis?.factExecutionReceipts.map((receipt) => receipt.receiptHash) ?? []
      ).sort((left, right) => left.localeCompare(right));
      for (const record of semanticRecords) {
        expect(record).toMatchObject({
          schemaVersion: 1,
          state: 'consumed',
          requestHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
          attestationHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
          executionHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
          reviewReceiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
          recordHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
        });
        const request = readRecord(record.request);
        const attestation = readRecord(record.attestation);
        const evidenceLoadReceipts = attestation.evidenceLoadReceipts as Array<
          Record<string, unknown>
        >;
        expect(attestation).toMatchObject({
          schemaVersion: 5,
          trustPolicyHash: semanticPolicy.policyHash,
          signatureAlgorithm: 'Ed25519',
          attestationHash: record.attestationHash,
        });
        // 真实 producer fixture 每次只选中一个 physical EvidenceEntry；这个 root 必须
        // 一次 load / witness resolve 承载完整 15 receipt、8 harvest-group universe。
        expect(evidenceLoadReceipts).toHaveLength(1);
        const harvestGroups = evidenceLoadReceipts[0]?.harvestGroups as Array<
          Record<string, unknown>
        >;
        expect(harvestGroups).toHaveLength(8);
        const bindings = harvestGroups.flatMap(
          (group) => group.executionReceiptBindings as Array<Record<string, unknown>>
        );
        expect(bindings).toHaveLength(15);
        expect(
          harvestGroups.some(
            (group) => (group.executionReceiptBindings as Array<Record<string, unknown>>).length > 1
          )
        ).toBe(true);
        expect(
          bindings
            .map((binding) => String(binding.executionReceiptHash))
            .sort((left, right) => left.localeCompare(right))
        ).toEqual(expectedReceiptHashes);
        const typedRequest = request as unknown as Parameters<
          typeof consumeMainSemanticDispositionReviewDurableAttestationV5
        >[0]['expectedSemanticRequest'];
        const typedAttestation = attestation as unknown as Parameters<
          typeof assertSemanticDispositionReviewDurableAttestationV5
        >[0]['attestation'];
        const typedPolicy = semanticPolicy as unknown as Parameters<
          typeof assertSemanticDispositionReviewDurableAttestationV5
        >[0]['expectedTrustPolicy'];
        assertSemanticDispositionReviewDurableAttestationV5({
          attestation: typedAttestation,
          expectedTrustPolicy: typedPolicy,
        });
        expect(
          consumeMainSemanticDispositionReviewDurableAttestationV5({
            attestation: typedAttestation,
            expectedSemanticRequest: typedRequest,
            expectedTrustPolicy: typedPolicy,
          }).receiptHash
        ).toBe(record.reviewReceiptHash);
      }
      const dispositionRows = terminalRows.filter(
        (row) => row.terminalFate === 'reviewed-merge' || row.terminalFate === 'reviewed-duplicate'
      );
      expect(dispositionRows).toHaveLength(5);
      expect(
        new Set(dispositionRows.map((row) => row.dispositionReview?.reviewer.invocationId)).size
      ).toBe(5);
      expect(
        new Set(dispositionRows.map((row) => row.dispositionReview?.reviewer.outputHash)).size
      ).toBe(5);
      dispositionRows.forEach((row, index) => {
        const invocation = fixture.agentService.dispositionReviewInvocations[index];
        const review = row.dispositionReview;
        if (!invocation || !review) {
          throw new Error(`fixture disposition authority missing:${index}`);
        }
        expect(review).toMatchObject({
          reviewKind: 'producer-non-draft',
          currentAnalysisFixpointHash: checkpoint.analysis?.fixpoint.fixpointHash,
          populationHash: checkpoint.analysis?.epoch.population.populationHash,
          executionScope: {
            finalExpandedScheduleHash:
              checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash,
          },
          verdict: 'pass',
          reasonCode: expect.stringContaining('fixture-independent-disposition-pass:'),
          reviewer: {
            providerId: 'fixture',
            modelId: 'fixture-reviewer',
            modelVersion: expect.stringContaining('/semantic-disposition-review/frozen-evidence'),
            promptHash: byteSha(invocation.prompt),
            runId: `main-semantic-review:${fixture.runId}`,
            invocationId: expect.stringContaining(`semantic-review:${fixture.runId}:`),
            loadReceiptHash: semanticPolicy.reviewerModelLoadReceiptHash,
            outputHash: byteSha(invocation.reply),
          },
        });
      });
      const coverageStages = checkpoint as unknown as {
        analysis: Parameters<typeof buildStrictCandidateCoverage>[0]['analysis'];
        planning: {
          compiledPlan: Parameters<typeof buildStrictCandidateCoverage>[0]['compiledPlan'];
        };
        privateCorpusContent: Parameters<typeof buildStrictCandidateCoverage>[0]['privateCorpus'];
      };
      // 两个反例都必须在语义审核之前拒绝。访问后续会话意味着越过了待测守卫。
      type CoverageInput = Parameters<typeof buildStrictCandidateCoverage>[0];
      function checkCorpus(privateCorpus: CoverageInput['privateCorpus']) {
        return buildStrictCandidateCoverage({
          analysis: coverageStages.analysis,
          compiledPlan: coverageStages.planning.compiledPlan,
          expressionSets: coverageStages.analysis.expressionSets,
          privateCorpus,
          producerModelHash: sha('strict-model'),
          reviewerIdentity: {
            provider: 'fixture',
            model: 'fixture-reviewer',
            method: 'frozen-evidence',
          },
          runId: 'strict-integration-run',
          get semanticReviewSession(): CoverageInput['semanticReviewSession'] {
            throw new Error('Unexpected semantic review session');
          },
          get semanticReviewCheckpoint(): CoverageInput['semanticReviewCheckpoint'] {
            throw new Error('Unexpected semantic review checkpoint');
          },
        });
      }
      const residueCorpus = coverageStages.privateCorpusContent;
      const residueTerminal = residueCorpus.expressionTerminalRows[0];
      if (!residueTerminal) {
        throw new Error('fixture terminal row missing');
      }
      await expect(
        checkCorpus({
          ...residueCorpus,
          expressionTerminalRows: [
            { ...residueTerminal, recipeId: null, terminalFate: 'g2-rejected' },
            ...residueCorpus.expressionTerminalRows.slice(1),
          ],
        })
      ).rejects.toThrow('STRICT_G3_RESIDUE_REJECTED');
      await expect(checkCorpus({ ...residueCorpus, readyMembers: [] })).rejects.toThrow(
        'STRICT_G3_CONTENT_TARGET_NOT_READY'
      );
      const preparedRows = await fsp.readdir(path.join(operationRoot, 'prepared-rows'));
      expect(preparedRows).toHaveLength(1);
      const preparedRowName = preparedRows[0];
      if (!preparedRowName) {
        throw new Error('fixture prepared-row checkpoint missing');
      }
      const preparedRow = await readJson(
        path.join(operationRoot, 'prepared-rows', preparedRowName)
      );
      expect(preparedRow).toMatchObject({
        g1ReceiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
        admissionReceiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
        g2ReceiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
        checkpointHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      expect(checkpoint.finalization?.servingManifest?.servingSnapshotValidationHash).toBe(
        checkpoint.finalization?.servingSnapshotValidation?.receiptHash
      );
      expect(checkpoint.finalization?.preparedPublicRoute?.route.snapshotId).toMatch(
        /^snapshot-[a-f0-9]{64}$/u
      );
      const publicationRoot = path.join(fixture.dataRoot, '.asd/context/recipe-publications');
      await expect(fsp.stat(path.join(publicationRoot, 'marker.json'))).resolves.toMatchObject({
        isFile: expect.any(Function),
      });
      const marker = JSON.parse(
        await fsp.readFile(path.join(publicationRoot, 'marker.json'), 'utf8')
      ) as Record<string, unknown>;
      expect(marker).toMatchObject({
        schemaVersion: 1,
        mode: 'strict-v1',
        routeSchemaVersion: 1,
        projectIdentityHash: fixture.projectIdentityHash,
        migrationBundleHash: hashCanonicalJson(readAlembicMigrationBundleManifest()),
      });
      const publicRoute = JSON.parse(
        await fsp.readFile(path.join(publicationRoot, 'active.json'), 'utf8')
      ) as {
        expansionLedgerHeadHash: string;
        finalCodeFactGenerationManifestHash: string;
        finalExpandedScheduleHash: string;
        snapshotId: string;
        servingSnapshotManifestHash: string;
        vectorGenerationId: string;
        vectorManifestHash: string;
        servingSnapshotValidationHash?: unknown;
      };
      expect(publicRoute.snapshotId).toMatch(/^snapshot-[a-f0-9]{64}(?:-[a-f0-9-]{36})?$/u);
      expect(publicRoute.expansionLedgerHeadHash).toBe(
        checkpoint.analysis?.expansionLedgerHeadHash
      );
      expect(publicRoute.finalExpandedScheduleHash).toBe(
        checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash
      );
      expect(publicRoute.finalCodeFactGenerationManifestHash).toBe(
        checkpoint.analysis?.factExecutionManifest.manifestHash
      );
      await expect(
        fsp.stat(path.join(fixture.dataRoot, 'public/active.json'))
      ).rejects.toMatchObject({
        code: 'ENOENT',
      });
      expect(publicRoute).not.toHaveProperty('servingSnapshotValidationHash');
      expect(publicRoute).not.toHaveProperty('path');
      expect(publicRoute).not.toHaveProperty('dataRoot');
      expect(publicRoute).not.toHaveProperty('privateCorpusRevision');
      const snapshotRoot = path.join(publicationRoot, 'snapshots', publicRoute.snapshotId);
      const servingManifest = await readJson(path.join(snapshotRoot, 'manifest.json'));
      expect(servingManifest.manifestHash).toBe(publicRoute.servingSnapshotManifestHash);
      expect(hashCanonicalJson(withoutKey(servingManifest, 'manifestHash'))).toBe(
        servingManifest.manifestHash
      );
      const dataManifest = await readJson(
        path.join(snapshotRoot, 'data/candidate-data-manifest.json')
      );
      expect(hashCanonicalJson(withoutKey(dataManifest, 'manifestHash'))).toBe(
        dataManifest.manifestHash
      );
      expect(servingManifest.candidateDataManifestHash).toBe(dataManifest.manifestHash);
      const physicalFiles = (dataManifest.files as Array<{ relativePath: string }>).map(
        (row) => row.relativePath
      );
      expect(physicalFiles).toEqual(
        expect.arrayContaining([
          '.asd/alembic.db',
          '.asd/config.json',
          '.asd/context/recipe-vector-active.json',
          'serving-coverage.json',
          `.asd/context/recipe-vector-generations/${publicRoute.vectorGenerationId}/manifest.json`,
        ])
      );
      expect(physicalFiles.some((file) => file.startsWith('Alembic/recipes/'))).toBe(true);
      expect(
        physicalFiles.some((file) =>
          file.startsWith(
            `.asd/context/recipe-vector-generations/${publicRoute.vectorGenerationId}/store/`
          )
        )
      ).toBe(true);
      const publicVectorActive = await readJson(
        path.join(snapshotRoot, 'data/.asd/context/recipe-vector-active.json')
      );
      expect(publicVectorActive).toMatchObject({
        generationId: publicRoute.vectorGenerationId,
        manifestHash: publicRoute.vectorManifestHash,
      });
      const publicVectorManifest = await readJson(
        path.join(
          snapshotRoot,
          'data/.asd/context/recipe-vector-generations',
          publicRoute.vectorGenerationId,
          'manifest.json'
        )
      );
      expect(publicVectorManifest).toMatchObject({
        generationId: publicRoute.vectorGenerationId,
        manifestHash: publicRoute.vectorManifestHash,
        status: 'ready',
      });
      for (const fileName of [
        'candidate-coverage.json',
        'g4-receipt.json',
        'final-coverage.json',
        'serving-snapshot-validation.json',
        'lineage.json',
      ]) {
        await expect(fsp.stat(path.join(snapshotRoot, fileName))).resolves.toBeDefined();
      }
      const finalCoverage = await readJson(path.join(snapshotRoot, 'final-coverage.json'));
      const candidateCoverage = await readJson(path.join(snapshotRoot, 'candidate-coverage.json'));
      const servingCoverage = await readJson(path.join(snapshotRoot, 'data/serving-coverage.json'));
      const servingValidation = await readJson(
        path.join(snapshotRoot, 'serving-snapshot-validation.json')
      );
      const publicLineage = await readJson(path.join(snapshotRoot, 'lineage.json'));
      expect(servingManifest.finalCoverageBindingHash).toBe(finalCoverage.receiptHash);
      expect(servingCoverage).toEqual(candidateCoverage);
      expect(dataManifest.candidateCoverageReceiptHash).toBe(candidateCoverage.receiptHash);
      expect(finalCoverage.candidateCoverageReceiptHash).toBe(candidateCoverage.receiptHash);
      expect(servingManifest.servingSnapshotValidationHash).toBe(servingValidation.receiptHash);
      expect(servingValidation).toMatchObject({
        snapshotId: publicRoute.snapshotId,
        candidateDataManifestHash: dataManifest.manifestHash,
        vectorGenerationId: publicRoute.vectorGenerationId,
        vectorManifestHash: publicRoute.vectorManifestHash,
        verdict: 'pass',
      });
      expect(servingValidation).toMatchObject({
        expansionLedgerHeadHash: checkpoint.analysis?.expansionLedgerHeadHash,
        finalExpandedScheduleHash:
          checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash,
        finalCodeFactGenerationManifestHash:
          checkpoint.analysis?.factExecutionManifest.manifestHash,
      });
      // Core manifest v1 通过 sealed validation receipt 绑定完整 lineage；不能擅自扩展其
      // exact-key schema，因此这里同时验证 hash 边与物理 lineage readback。
      expect(servingManifest.servingSnapshotValidationHash).toBe(servingValidation.receiptHash);
      expect(publicLineage).toMatchObject({
        expansionLedgerHeadHash: checkpoint.analysis?.expansionLedgerHeadHash,
        finalExpandedScheduleHash:
          checkpoint.analysis?.finalExpandedSchedule.finalExpandedScheduleHash,
        finalCodeFactGenerationManifestHash:
          checkpoint.analysis?.factExecutionManifest.manifestHash,
        hypothesisExpressionSetManifestHash: expressionSetManifestHash,
      });
      const publicDatabasePath = path.join(snapshotRoot, 'data/.asd/alembic.db');
      const publicDatabase = new Database(publicDatabasePath, {
        readonly: true,
        fileMustExist: true,
      });
      try {
        expect(publicDatabase.pragma('integrity_check', { simple: true })).toBe('ok');
        expect((publicDatabase.pragma('foreign_key_check') as unknown[]).length).toBe(0);
        const activeRecipeIds = publicDatabase
          .prepare("SELECT id FROM knowledge_entries WHERE lifecycle = 'active' ORDER BY id")
          .all()
          .map((row) => String((row as { id: unknown }).id));
        expect(activeRecipeIds).toEqual(dataManifest.activeRecipeIds);
        const refRecipeIds = publicDatabase
          .prepare('SELECT DISTINCT recipe_id FROM recipe_source_refs ORDER BY recipe_id')
          .all()
          .map((row) => String((row as { recipe_id: unknown }).recipe_id));
        expect(refRecipeIds).toEqual(activeRecipeIds);
      } finally {
        publicDatabase.close();
      }
      await expect(fsp.stat(`${publicDatabasePath}-wal`)).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(fsp.stat(`${publicDatabasePath}-shm`)).rejects.toMatchObject({ code: 'ENOENT' });
      const servingConfig = await readJson(path.join(snapshotRoot, 'data/.asd/config.json'));
      expect(servingConfig).toMatchObject({ kind: 'strict-public-serving-config' });
      expect(JSON.stringify(servingConfig)).not.toContain('credentialLocationSymbol');
      const enrolledSourceConfig = await readJson(path.join(fixture.dataRoot, '.asd/config.json'));
      expect(enrolledSourceConfig).toMatchObject({
        provider: 'fixture',
        model: 'fixture-embedding-v1',
        credentialLocationSymbol: 'env:STRICT_FIXTURE_ONLY',
        semanticReviewTrust: {
          schemaVersion: 1,
          state: 'enrolled',
          trustRootId: semanticPolicy.trustRootId,
          publicKeyHash: semanticPolicy.publicKeyHash,
        },
      });
      expect(withoutKey(enrolledSourceConfig, 'semanticReviewTrust')).toEqual(
        withoutKey(
          JSON.parse(fixture.sourceConfigBytes) as Record<string, unknown>,
          'semanticReviewTrust'
        )
      );
      for (const serialized of [JSON.stringify(checkpoint), JSON.stringify(report)]) {
        expect(serialized).not.toContain('candidateOracle');
        expect(serialized).not.toContain('candidateHandle');
      }
      expect(fixture.agentService.networkRequestCount).toBe(0);
      const journalPath = path.join(operationRoot, 'strict-production.journal.jsonl');
      const durableRows = (await fsp.readFile(journalPath, 'utf8'))
        .trim()
        .split('\n')
        .map((row) => JSON.parse(row) as { state: string; payload?: Record<string, unknown> });
      const preparedIndex = durableRows.findIndex((row) => row.state === 'PUBLIC_CAS_PREPARED');
      expect(preparedIndex).toBeGreaterThan(0);
      await fsp.writeFile(
        journalPath,
        `${durableRows
          .slice(0, preparedIndex + 1)
          .map((row) => JSON.stringify(row))
          .join('\n')}\n`
      );
      await fsp.rm(path.join(operationRoot, 'strict-production.runtime-report.json'));
      const trustRoot = path.join(fixture.dataRoot, '.asd/semantic-review-trust');
      const signingKeyPath = path.join(trustRoot, 'signing-key.pk8');
      const approvedRegistryPath = path.join(trustRoot, 'approved-policies.json');
      const signingKeyBytes = await fsp.readFile(signingKeyPath);
      const approvedRegistryBytes = await fsp.readFile(approvedRegistryPath);
      const enrolledHostConfigBytes = await fsp.readFile(
        path.join(fixture.dataRoot, '.asd/config.json')
      );
      await fsp.rm(trustRoot, { recursive: true });
      fixture.restartSemanticReviewFactory();
      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_SEMANTIC_REVIEW_TRUST_PAIR_MISSING'
      );
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(5);
      await expect(fsp.stat(signingKeyPath)).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(fsp.stat(approvedRegistryPath)).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(fsp.readFile(path.join(fixture.dataRoot, '.asd/config.json'))).resolves.toEqual(
        enrolledHostConfigBytes
      );
      await fsp.mkdir(trustRoot, { mode: 0o700 });
      await fsp.writeFile(signingKeyPath, signingKeyBytes, { mode: 0o600 });
      await fsp.writeFile(approvedRegistryPath, approvedRegistryBytes, { mode: 0o644 });
      const recovered = await executeFixture(fixture);
      expect(recovered).toMatchObject({ mode: 'strict-production', status: 'FINALIZED' });
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(5);
      const recoveredCheckpoint = await readJson(
        path.join(operationRoot, 'strict-production.checkpoint.json')
      );
      expect(readRecord(recoveredCheckpoint).semanticReview).toEqual(
        readRecord(checkpoint as unknown).semanticReview
      );
      const recoveredRows = (await fsp.readFile(journalPath, 'utf8'))
        .trim()
        .split('\n')
        .map((row) => JSON.parse(row) as { state: string; payload?: Record<string, unknown> });
      expect(
        recoveredRows.find((row) => row.state === 'PUBLIC_CAS_COMMITTED')?.payload?.status
      ).toBe('recovered');
      const replay = await executeFixture(fixture);
      expect(replay).toMatchObject({ mode: 'strict-production', status: 'FINALIZED' });
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(5);
      const replayJournal = (await fsp.readFile(journalPath, 'utf8')).trim().split('\n');
      expect(replayJournal).toHaveLength(journal.length);
      const activePath = path.join(publicationRoot, 'active.json');
      const canonicalRouteBytes = await fsp.readFile(activePath, 'utf8');
      await fsp.writeFile(activePath, `${JSON.stringify(publicRoute, null, 2)}\n`);
      const unhandledRejections: unknown[] = [];
      const onUnhandledRejection = (reason: unknown) => unhandledRejections.push(reason);
      const originalClose = StrictProductionJournal.prototype.close;
      const closeSpy = vi
        .spyOn(StrictProductionJournal.prototype, 'close')
        .mockImplementation(async function (this: StrictProductionJournal) {
          await new Promise<void>((resolve) => setTimeout(resolve, 20));
          return originalClose.call(this);
        });
      process.prependListener('unhandledRejection', onUnhandledRejection);
      try {
        await expect(executeFixture(fixture)).rejects.toThrow(
          'STRICT_FINALIZED_PUBLIC_ROUTE_DIVERGENCE'
        );
        await new Promise<void>((resolve) => setImmediate(resolve));
        expect(unhandledRejections).toEqual([]);
      } finally {
        process.removeListener('unhandledRejection', onUnhandledRejection);
        closeSpy.mockRestore();
      }
      await fsp.writeFile(activePath, canonicalRouteBytes);
      await persistRequestedEvidence(
        operationRoot,
        fixture.dataRoot,
        fixture.agentService.dispositionReviewInvocations
      );
      await fsp.rm(operationRoot, { recursive: true });
      await fsp.rm(path.join(fixture.dataRoot, '.asd/context/recipe-runs'), { recursive: true });
      const detachedPublicationRoot = path.join(
        fixture.dataRoot,
        '.asd/context/recipe-publications'
      );
      const detachedMarker = await readJson(path.join(detachedPublicationRoot, 'marker.json'));
      const detachedRoute = await readJson(path.join(detachedPublicationRoot, 'active.json'));
      const detachedSnapshotRoot = path.join(
        detachedPublicationRoot,
        'snapshots',
        String(detachedRoute.snapshotId)
      );
      const detachedDataManifest = await readJson(
        path.join(detachedSnapshotRoot, 'data/candidate-data-manifest.json')
      );
      expect(detachedMarker.projectIdentityHash).toBe(fixture.projectIdentityHash);
      expect(detachedDataManifest.manifestHash).toBe(servingManifest.candidateDataManifestHash);
      for (const row of detachedDataManifest.files as Array<{
        relativePath: string;
        byteHash: string;
      }>) {
        expect(
          `sha256:${createHash('sha256')
            .update(await fsp.readFile(path.join(detachedSnapshotRoot, 'data', row.relativePath)))
            .digest('hex')}`
        ).toBe(row.byteHash);
      }
      const detachedDatabase = new Database(
        path.join(detachedSnapshotRoot, 'data/.asd/alembic.db'),
        {
          readonly: true,
          fileMustExist: true,
        }
      );
      try {
        expect(detachedDatabase.pragma('integrity_check', { simple: true })).toBe('ok');
        expect(await readJson(path.join(detachedSnapshotRoot, 'manifest.json'))).toMatchObject({
          manifestHash: detachedRoute.servingSnapshotManifestHash,
        });
        expect(
          await readJson(path.join(detachedSnapshotRoot, 'data/serving-coverage.json'))
        ).toEqual(await readJson(path.join(detachedSnapshotRoot, 'candidate-coverage.json')));
        expect(
          await readJson(
            path.join(detachedSnapshotRoot, 'data/.asd/context/recipe-vector-active.json')
          )
        ).toMatchObject({ generationId: detachedRoute.vectorGenerationId });
      } finally {
        detachedDatabase.close();
      }
    } finally {
      fixture.database.close();
    }
  }, 30_000);

  it.each([
    ['missing', 'ALEMBIC_AGENT_SEMANTIC_REVIEW_OUTPUT_INVALID'],
    ['malformed', 'ALEMBIC_AGENT_SEMANTIC_REVIEW_OUTPUT_INVALID'],
    ['tool-calling', 'ALEMBIC_AGENT_SEMANTIC_REVIEW_OUTPUT_INVALID'],
    ['reject', 'STRICT_SEMANTIC_REVIEW_REJECTED:producer-non-draft'],
    ['stale', 'ALEMBIC_AGENT_SEMANTIC_REVIEW_OUTPUT_INVALID'],
    ['rebound', 'ALEMBIC_AGENT_SEMANTIC_REVIEW_OUTPUT_INVALID'],
    ['reused', 'ALEMBIC_AGENT_SEMANTIC_REVIEW_OUTPUT_INVALID'],
  ] as const)(
    'fails closed before terminal closure when disposition reviewer output is %s',
    async (dispositionReviewerMode, expectedError) => {
      const fixture = await createFixture({ dispositionReviewerMode });
      try {
        await expect(executeFixture(fixture)).rejects.toThrow(expectedError);
        const checkpoint = await readJson(
          path.join(
            fixture.dataRoot,
            'strict-production/operations/strict-integration-run',
            'strict-production.checkpoint.json'
          )
        );
        expect(checkpoint).not.toHaveProperty('privateCorpusContent');
        expect(checkpoint).not.toHaveProperty('candidateCoverage');
        await expect(
          fsp.stat(path.join(fixture.dataRoot, '.asd/context/recipe-publications/active.json'))
        ).rejects.toMatchObject({ code: 'ENOENT' });
      } finally {
        fixture.database.close();
      }
    },
    30_000
  );

  // 基准执行只做一次。每个反例从相同检查点和日志前缀开始，串行使用同一私有库。
  // 拆开记录耗时和错误，避免十二次独立重放共用一次 30 秒预算。
  describe.sequential('rejects missing or tampered public lineage before PUBLIC_CAS_PREPARED and detects checkpoint divergence', () => {
    const ownedRoots: string[] = [];
    let fixture: Awaited<ReturnType<typeof createFixture>>;
    type Mutation = (checkpoint: Record<string, unknown>) => void;
    let replay: (mutate: Mutation, expectedError: string) => Promise<void>;
    afterAll(async () => {
      try {
        fixture?.database.close();
      } finally {
        await disposeFixtures(ownedRoots);
      }
    });
    beforeAll(async () => {
      fixture = await createFixture({}, ownedRoots);
      await expect(executeFixture(fixture)).resolves.toMatchObject({ status: 'FINALIZED' });
      const operationRoot = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run'
      );
      const checkpointPath = path.join(operationRoot, 'strict-production.checkpoint.json');
      const journalPath = path.join(operationRoot, 'strict-production.journal.jsonl');
      const activePath = path.join(
        fixture.dataRoot,
        '.asd/context/recipe-publications/active.json'
      );
      const originalCheckpoint = await readJson(checkpointPath);
      const originalRows = (await fsp.readFile(journalPath, 'utf8'))
        .trim()
        .split('\n')
        .map((row) => JSON.parse(row) as { state: string });
      const baselineIndex = originalRows.findIndex(
        (row) => row.state === 'BASELINE_FACT_SCHEDULE_FROZEN'
      );
      if (baselineIndex < 0) {
        throw new Error('fixture baseline schedule journal row missing');
      }

      replay = async (mutate, expectedError) => {
        const checkpoint = structuredClone(originalCheckpoint);
        mutate(checkpoint);
        await fsp.writeFile(checkpointPath, `${JSON.stringify(checkpoint)}\n`);
        await fsp.writeFile(
          journalPath,
          `${originalRows
            .slice(0, baselineIndex + 1)
            .map((row) => JSON.stringify(row))
            .join('\n')}\n`
        );
        await fsp.chmod(activePath, 0o600).catch(() => {});
        await fsp.rm(activePath, { force: true });
        await expect(executeFixture(fixture)).rejects.toThrow(expectedError);
        const failedStates = (await fsp.readFile(journalPath, 'utf8'))
          .trim()
          .split('\n')
          .map((row) => (JSON.parse(row) as { state: string }).state);
        expect(failedStates).not.toContain('PUBLIC_CAS_PREPARED');
      };
    });
    function registerCase(mutate: Mutation, expectedError: string, title = expectedError) {
      it(title, async () => replay(mutate, expectedError), 30_000);
    }

    registerCase((checkpoint) => {
      delete readRecord(checkpoint.analysis).finalExpandedSchedule;
    }, 'STRICT_ANALYSIS_PUBLIC_LINEAGE_MISSING');
    registerCase((checkpoint) => {
      readRecord(readRecord(checkpoint.analysis).factExecutionManifest).manifestHash =
        sha('tampered-fact-manifest');
    }, 'STRICT_ANALYSIS_FACT_MANIFEST_LINEAGE_INVALID');
    registerCase((checkpoint) => {
      const route = readRecord(
        readRecord(readRecord(checkpoint.finalization).preparedPublicRoute).route
      );
      route.expansionLedgerHeadHash = sha('tampered-finalization-lineage');
    }, 'STRICT_FINALIZATION_CHECKPOINT_DIVERGENCE');
    registerCase((checkpoint) => {
      const rows = readRecord(checkpoint.privateCorpusContent).expressionTerminalRows as Array<
        Record<string, unknown>
      >;
      const reviewed = rows.find((row) => readRecord(row.dispositionReview).reviewer);
      if (!reviewed) {
        throw new Error('fixture disposition review row missing');
      }
      readRecord(readRecord(reviewed.dispositionReview).reviewer).outputHash =
        sha('tampered-review-output');
    }, 'PRODUCTION_ACTOR_IDENTITY_INVALID');
    registerCase((checkpoint) => {
      delete checkpoint.semanticReview;
    }, 'STRICT_SEMANTIC_REVIEW_CHECKPOINT_MISSING');
    const semanticMutations: Record<string, Mutation> = {
      'missing signature': (semanticReview) => {
        const record = firstSemanticRecord(semanticReview);
        readRecord(record.attestation).signatureBase64 = '';
      },
      'incorrect signature': (semanticReview) => {
        const record = firstSemanticRecord(semanticReview);
        readRecord(record.attestation).signatureBase64 = Buffer.from(
          'wrong-signature',
          'utf8'
        ).toString('base64');
      },
      'changed request hash': (semanticReview) => {
        const record = firstSemanticRecord(semanticReview);
        readRecord(record.request).requestHash = sha('tampered-request');
        record.requestHash = sha('tampered-request');
      },
      'altered witness': (semanticReview) => {
        const record = firstSemanticRecord(semanticReview);
        const loadReceipt = (
          readRecord(record.attestation).evidenceLoadReceipts as Array<Record<string, unknown>>
        )[0];
        if (!loadReceipt) {
          throw new Error('fixture semantic load receipt missing');
        }
        loadReceipt.witnessBindingHash = sha('tampered-witness');
      },
      'changed evidence store': (semanticReview) => {
        const policy = readRecord(semanticReview.policy);
        policy.evidenceStoreConfigHash = sha('tampered-store-config');
      },
      'changed reviewer model': (semanticReview) => {
        const policy = readRecord(semanticReview.policy);
        policy.reviewerModelLoadReceiptHash = sha('tampered-model-load');
      },
      'cross-record replay': (semanticReview) => {
        const records = semanticReview.records as Array<Record<string, unknown>>;
        const first = records[0];
        const second = records[1];
        if (!first || !second) {
          throw new Error('fixture semantic replay records missing');
        }
        first.attestation = structuredClone(second.attestation);
        first.attestationHash = readRecord(first.attestation).attestationHash;
        first.executionHash = readRecord(readRecord(first.attestation).execution).executionHash;
      },
    };
    for (const [label, mutateSemanticReview] of Object.entries(semanticMutations)) {
      registerCase(
        (checkpoint) => {
          const semanticReview = readRecord(checkpoint.semanticReview);
          mutateSemanticReview(semanticReview);
          rehashSemanticReviewCheckpoint(semanticReview);
        },
        'SEMANTIC_',
        label
      );
    }
  });

  it('conserves an explicit zero expression and rejects unsupported investigated-empty G3', async () => {
    const fixture = await createFixture({ producerMode: 'zero' });
    try {
      await expect(executeFixture(fixture)).rejects.toThrow(
        'SEMANTIC_DISPOSITION_REVIEW_NEGATIVE_EVIDENCE_INVALID'
      );
      const operationRoot = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run'
      );
      const checkpoint = await readJson(
        path.join(operationRoot, 'strict-production.checkpoint.json')
      );
      const content = readRecord(checkpoint.privateCorpusContent);
      const terminalRows = content.expressionTerminalRows as Array<Record<string, unknown>>;
      expect(terminalRows).toHaveLength(1);
      expect(terminalRows[0]).toMatchObject({
        expressionId: expect.stringMatching(/^zero:/u),
        recipeId: null,
        terminalFate: 'reviewed-zero',
        terminalReceiptId: expect.stringMatching(/^knowledge-review:/u),
        terminalReceiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      const expressionSetReceipts = content.hypothesisExpressionSetReceipts as Array<
        Record<string, unknown>
      >;
      expect(expressionSetReceipts).toHaveLength(1);
      expect(expressionSetReceipts[0]).toMatchObject({
        conservation: {
          authored: 0,
          terminal: 0,
          unresolved: 0,
        },
        terminalClosure: 'reviewed-non-draft',
        receiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      expect(content.g1Receipts).toHaveLength(1);
      expect((content.g1Receipts as Array<Record<string, unknown>>)[0]).toMatchObject({
        candidateFingerprint: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
        verdict: 'pass',
        receiptHash: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
      });
      expect(content.readyMembers).toEqual([]);
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(1);
      const semanticRecords = readRecord(checkpoint.semanticReview).records as Array<
        Record<string, unknown>
      >;
      expect(semanticRecords).toHaveLength(1);
      expect(semanticRecords[0]).toMatchObject({
        state: 'consumed',
        attestation: {
          schemaVersion: 5,
          signatureAlgorithm: 'Ed25519',
        },
      });
      expect(checkpoint).not.toHaveProperty('candidateCoverage');
      await expect(
        fsp.stat(path.join(fixture.dataRoot, '.asd/context/recipe-publications/active.json'))
      ).rejects.toMatchObject({ code: 'ENOENT' });
    } finally {
      fixture.database.close();
    }
  }, 30_000);

  it('rejects a non-empty population before invoking investigated-empty review', async () => {
    const fixture = await createFixture({ producerMode: 'no-hypothesis' });
    try {
      await expect(executeFixture(fixture)).rejects.toThrow(
        'SEMANTIC_DISPOSITION_REVIEW_NEGATIVE_EVIDENCE_INVALID'
      );
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(0);
      const checkpoint = await readJson(
        path.join(
          fixture.dataRoot,
          'strict-production/operations/strict-integration-run',
          'strict-production.checkpoint.json'
        )
      );
      expect(checkpoint).not.toHaveProperty('candidateCoverage');
    } finally {
      fixture.database.close();
    }
  }, 30_000);

  it('does not fall back to the removed V1 reviewer when investigated-empty context is invalid', async () => {
    const fixture = await createFixture({ producerMode: 'no-hypothesis' });
    try {
      await expect(executeFixture(fixture)).rejects.toThrow(
        'SEMANTIC_DISPOSITION_REVIEW_NEGATIVE_EVIDENCE_INVALID'
      );
      expect(fixture.agentService.dispositionReviewInvocations).toHaveLength(0);
      const checkpoint = await readJson(
        path.join(
          fixture.dataRoot,
          'strict-production/operations/strict-integration-run',
          'strict-production.checkpoint.json'
        )
      );
      expect(checkpoint).not.toHaveProperty('semanticReview');
      expect(checkpoint).not.toHaveProperty('candidateCoverage');
    } finally {
      fixture.database.close();
    }
  }, 30_000);

  it.each([
    ['reject', 'g2-rejected'],
    ['narrow-generic', 'g2-rejected'],
    ['narrow-covered', 'g2-rejected'],
    ['merge', 'g2-rejected'],
    ['duplicate', 'g2-rejected'],
    ['narrow-duplicate', 'g2-rejected'],
    ['narrow-merge', 'g2-rejected'],
    ['narrow', 'revision-required'],
    ['malformed', 'failed'],
  ] as const)(
    'G2 %s records %s without handing the candidate to storage',
    async (mode, expected) => {
      const fixture = await createFixture({ reviewerMode: mode });
      const persist = vi.spyOn(
        RecipeProductionGateway.prototype,
        'persistPreparedReviewedCandidate'
      );
      const expectedError =
        expected === 'failed'
          ? 'EXPRESSION_SET_TERMINAL_HEAD_UNRESOLVED'
          : expected === 'revision-required'
            ? 'STRICT_G2_REVISION_REQUIRED'
            : 'EXPRESSION_SET_TERMINAL_HEAD_NOT_CLOSED';
      try {
        await expect(executeFixture(fixture)).rejects.toThrow(expectedError);
        const checkpoint = await readJson(
          path.join(
            fixture.dataRoot,
            'strict-production/operations/strict-integration-run',
            'strict-production.checkpoint.json'
          )
        );
        const independent = checkpoint.independentReviews as StrictIndependentReviewCheckpoint;
        expect(independent.records.length).toBeGreaterThan(0);
        expect(independent.records.length).toBe(fixture.agentService.independentCalls);
        for (const { result, decision } of independent.records) {
          expect(result.kind).toBe(expected);
          if (result.kind === 'failed') {
            expect(decision.axes).toEqual([]);
            expect(result).not.toHaveProperty('g2');
            expect(result.gate).toMatchObject({
              terminalFate: 'failed',
              gateReturn: {
                gate: 'G2',
                verdict: 'failed',
                reasonCode: 'review-output-invalid',
                permittedMutation: 'none',
              },
            });
          } else {
            const revise = expected === 'revision-required';
            expect(decision.verdict).toBe(revise ? 'narrow' : 'reject');
            expect(result.g2).toMatchObject({
              verdict: revise ? 'revise' : 'reject',
              permittedRepairFields: revise ? ['authored-projection'] : [],
              duplicate: { decision: 'no-match' },
              independentReview: {
                duplicateDecision: decision.duplicateDecision,
                decisionHash: decision.decisionHash,
              },
            });
          }
        }
        if (mode === 'duplicate' || mode === 'malformed' || mode === 'narrow') {
          // 重启后故意将模型切到通过；既有否决不能靠重抽结果穿过。损坏的决策也不能通过恢复。
          fixture.agentService.reviewerMode = 'pass';
          await expect(executeFixture(fixture)).rejects.toThrow(expectedError);
          expect(fixture.agentService.independentCalls).toBe(independent.records.length);
          const bad = structuredClone(independent);
          Object.assign(bad.records[0].decision, { decisionHash: '0'.repeat(64) });
          const altered = {
            ...bad,
            manifestHash: hashCanonicalJson({ schemaVersion: 1, records: bad.records }),
          };
          const file = path.join(
            fixture.dataRoot,
            'strict-production/operations/strict-integration-run/strict-production.checkpoint.json'
          );
          await fsp.writeFile(file, JSON.stringify({ ...checkpoint, independentReviews: altered }));
          await expect(executeFixture(fixture)).rejects.toThrow(
            'STRICT_REVIEW_DECISION_BINDING_INVALID'
          );
        }
        expect(persist).not.toHaveBeenCalled();
        expect(checkpoint).not.toHaveProperty('privateCorpusContent');
        expect(checkpoint).not.toHaveProperty('candidateCoverage');
        await expect(
          fsp.stat(path.join(fixture.dataRoot, '.asd/context/recipe-publications/active.json'))
        ).rejects.toMatchObject({ code: 'ENOENT' });
        expect(fixture.agentService.admissionNoWriteObserved).toBe(true);
        const initReceipt = await readJson(
          path.join(
            fixture.dataRoot,
            'strict-production/operations/strict-integration-run',
            'strict-private-revision-init-receipt.json'
          )
        );
        const corpusDatabase = new Database(
          path.join(
            fixture.dataRoot,
            '.asd/context/recipe-runs/strict-integration-run/corpora',
            String(initReceipt.revisionId),
            '.asd/alembic.db'
          ),
          { readonly: true, fileMustExist: true }
        );
        try {
          expect(
            (
              corpusDatabase.prepare('SELECT COUNT(*) AS count FROM knowledge_entries').get() as {
                count: number;
              }
            ).count
          ).toBe(0);
        } finally {
          corpusDatabase.close();
        }
      } finally {
        persist.mockRestore();
        fixture.database.close();
      }
    },
    30_000
  );

  it.each([
    ['same', 'STRICT_G2_REVIEWER_NOT_INDEPENDENT'],
    ['unknown', 'STRICT_INDEPENDENT_MODEL_ROUTES_REQUIRED'],
    ['fallback', 'STRICT_MODEL_RESPONSE_BINDING_MISMATCH'],
    ['unconfirmed', 'STRICT_MODEL_RESPONSE_BINDING_MISMATCH'],
    ['switch', 'STRICT_MODEL_PROVIDER_REPLACED'],
  ] as const)(
    'G2 model isolation fails closed on %s',
    async (modelFault, code) => {
      const fixture = await createFixture({ modelFault });
      const persist = vi.spyOn(
        RecipeProductionGateway.prototype,
        'persistPreparedReviewedCandidate'
      );
      try {
        await expect(executeFixture(fixture)).rejects.toThrow(code);
        expect(persist).not.toHaveBeenCalled();
        if (modelFault === 'same' || modelFault === 'unknown') {
          expect(fixture.modelCalls).toHaveLength(0);
        } else {
          expect(fixture.modelCalls).toContain('fixture-writer');
          expect(fixture.modelCalls).toContain('fixture-reviewer');
        }
        await expect(
          fsp.stat(path.join(fixture.dataRoot, '.asd/context/recipe-publications/active.json'))
        ).rejects.toMatchObject({ code: 'ENOENT' });
      } finally {
        persist.mockRestore();
        fixture.database.close();
      }
    },
    30000
  );

  it('G2 seals a real revision as historical and publishes only its verified successor', async () => {
    const fixture = await createFixture({ reviewerMode: 'repaired' });
    try {
      await expect(executeFixture(fixture)).resolves.toMatchObject({ status: 'FINALIZED' });
      const file = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run/strict-production.checkpoint.json'
      );
      const checkpoint = await readJson(file);
      const trace = checkpoint.independentReviews as StrictIndependentReviewCheckpoint;
      expect(trace.records[0]).toMatchObject({
        expressionId: 'expression-prior-0',
        repairAttempt: 0,
        result: { kind: 'repair-superseded', g2: { verdict: 'revise' } },
      });
      expect(trace.records[1]).toMatchObject({
        repairAttempt: 1,
        result: { kind: 'pass', g2: { verdict: 'pass' } },
      });
      const content = readRecord(checkpoint.privateCorpusContent);
      expect(content.hypothesisExpressionSetReceipts).toMatchObject([
        { version: 1, terminalHead: false, terminalClosure: 'historical' },
        { version: 2, terminalHead: true, terminalClosure: 'expressed' },
      ]);
      expect(content.expressionTerminalRows).toContainEqual(
        expect.objectContaining({
          expressionId: 'expression-prior-0',
          recipeId: null,
          terminalFate: 'repair-superseded',
        })
      );
      const calls = fixture.agentService.independentCalls;
      await expect(executeFixture(fixture)).resolves.toMatchObject({ status: 'FINALIZED' });
      expect(fixture.agentService.independentCalls).toBe(calls);
      // 复验已完成的批次也要回查两端身份，不能只检查最后的发布指针。
      const switchedProducer = structuredClone(checkpoint);
      readRecord(readRecord(switchedProducer.analysis).producerInvocation).servedModelId =
        'fixture-reviewer-snapshot';
      await fsp.writeFile(file, JSON.stringify(switchedProducer));
      await expect(executeFixture(fixture)).rejects.toThrow('STRICT_MODEL_SERVED_MISMATCH');
      const switchedReviewer = structuredClone(checkpoint);
      const ledger = switchedReviewer.independentReviews as StrictIndependentReviewCheckpoint;
      const proof = ledger.records[1].decision.modelEvidence;
      if (!proof) {
        throw new Error('fixture G2 proof missing');
      }
      Object.assign(proof.reviewer.route, { artifactHash: proof.producer.route.artifactHash });
      await fsp.writeFile(file, JSON.stringify(switchedReviewer));
      await expect(executeFixture(fixture)).rejects.toThrow('STRICT_MODEL_REVIEW_REPLAY_MISMATCH');
      expect(fixture.agentService.independentCalls).toBe(calls);
      await fsp.writeFile(file, JSON.stringify(withoutKey(checkpoint, 'independentReviews')));
      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_INDEPENDENT_REVIEW_CHECKPOINT_MISSING'
      );
      await fsp.writeFile(
        file,
        JSON.stringify({
          ...checkpoint,
          independentReviews: { ...trace, manifestHash: sha('changed') },
        })
      );
      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_INDEPENDENT_REVIEW_JOURNAL_DIVERGENCE'
      );
    } finally {
      fixture.database.close();
    }
  }, 30000);

  it('G2 records exhausted repair as a real rejection without granting another rewrite', async () => {
    const fixture = await createFixture({ reviewerMode: 'exhausted' });
    const persist = vi.spyOn(RecipeProductionGateway.prototype, 'persistPreparedReviewedCandidate');
    try {
      await expect(executeFixture(fixture)).rejects.toThrow(
        'EXPRESSION_SET_TERMINAL_HEAD_NOT_CLOSED'
      );
      const checkpoint = await readJson(
        path.join(
          fixture.dataRoot,
          'strict-production/operations/strict-integration-run/strict-production.checkpoint.json'
        )
      );
      const trace = checkpoint.independentReviews as StrictIndependentReviewCheckpoint;
      expect(trace.records.slice(0, 2).map((row) => row.result.kind)).toEqual([
        'repair-superseded',
        'repair-superseded',
      ]);
      expect(trace.records[2]).toMatchObject({
        repairAttempt: 2,
        decision: { verdict: 'reject', reasonCode: 'independent-repair-exhausted' },
        result: { kind: 'g2-rejected', g2: { verdict: 'reject', permittedRepairFields: [] } },
      });
      expect(persist).not.toHaveBeenCalled();
    } finally {
      persist.mockRestore();
      fixture.database.close();
    }
  }, 30000);

  it('G2 isolates a rejected candidate in a mixed batch and blocks G3 with residue', async () => {
    const fixture = await createFixture({ reviewerMode: 'mixed' });
    try {
      await expect(executeFixture(fixture)).rejects.toThrow('STRICT_G3_RESIDUE_REJECTED');
      const checkpoint = await readJson(
        path.join(
          fixture.dataRoot,
          'strict-production/operations/strict-integration-run/strict-production.checkpoint.json'
        )
      );
      const independent = checkpoint.independentReviews as StrictIndependentReviewCheckpoint;
      expect(independent.records[0].result.kind).toBe('g2-rejected');
      expect(independent.records[1].result.kind).toBe('pass');
      const rows = readRecord(checkpoint.privateCorpusContent).expressionTerminalRows as Array<
        Record<string, unknown>
      >;
      expect(rows).toHaveLength(6);
      expect(
        rows.find((row) => row.expressionId === independent.records[0].expressionId)
      ).toMatchObject({ terminalFate: 'g2-rejected', recipeId: null });
      expect(
        rows.find((row) => row.expressionId === independent.records[1].expressionId)
      ).toMatchObject({ terminalFate: 'content-ready' });
      expect(checkpoint).not.toHaveProperty('candidateCoverage');
    } finally {
      fixture.database.close();
    }
  }, 30000);

  it('fails closed when a prepared-row admission receipt changes during recovery', async () => {
    const fixture = await createFixture();
    try {
      await executeFixture(fixture);
      const operationRoot = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run'
      );
      const checkpointPath = path.join(operationRoot, 'strict-production.checkpoint.json');
      const checkpoint = await readJson(checkpointPath);
      for (const key of [
        'privateCorpusContent',
        'candidateCoverage',
        'privateCorpus',
        'publicServingData',
        'finalization',
        'publicServingBundle',
        'rejectedPublicSnapshotIds',
      ]) {
        delete checkpoint[key];
      }
      await fsp.writeFile(checkpointPath, `${JSON.stringify(checkpoint)}\n`);

      const journalPath = path.join(operationRoot, 'strict-production.journal.jsonl');
      const journalRows = (await fsp.readFile(journalPath, 'utf8'))
        .trim()
        .split('\n')
        .map((row) => JSON.parse(row) as { state: string });
      const expressionClosedIndex = journalRows.findIndex(
        (row) => row.state === 'HYPOTHESIS_EXPRESSION_SETS_CLOSED'
      );
      if (expressionClosedIndex < 0) {
        throw new Error('fixture expression-set journal row missing');
      }
      await fsp.writeFile(
        journalPath,
        `${journalRows
          .slice(0, expressionClosedIndex + 1)
          .map((row) => JSON.stringify(row))
          .join('\n')}\n`
      );

      const preparedRowsRoot = path.join(operationRoot, 'prepared-rows');
      const preparedRowNames = await fsp.readdir(preparedRowsRoot);
      const preparedRowName = preparedRowNames[0];
      if (!preparedRowName) {
        throw new Error('fixture prepared-row checkpoint missing');
      }
      const preparedRowPath = path.join(preparedRowsRoot, preparedRowName);
      const preparedRow = await readJson(preparedRowPath);
      preparedRow.admissionReceiptHash = sha('tampered-admission-receipt');
      preparedRow.checkpointHash = hashCanonicalJson(withoutKey(preparedRow, 'checkpointHash'));
      await fsp.writeFile(preparedRowPath, `${JSON.stringify(preparedRow)}\n`);

      const initReceipt = await readJson(
        path.join(operationRoot, 'strict-private-revision-init-receipt.json')
      );
      const privateCorpusDatabase = new Database(
        path.join(
          fixture.dataRoot,
          '.asd/context/recipe-runs/strict-integration-run/corpora',
          String(initReceipt.revisionId),
          '.asd/alembic.db'
        )
      );
      try {
        privateCorpusDatabase.exec(
          'DELETE FROM recipe_source_refs; DELETE FROM knowledge_entries;'
        );
      } finally {
        privateCorpusDatabase.close();
      }
      await fsp.rm(path.join(fixture.dataRoot, '.asd/context/recipe-publications/active.json'), {
        force: true,
      });
      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_PREPARED_ROW_CHECKPOINT_DIVERGENCE'
      );
    } finally {
      fixture.database.close();
    }
  }, 30_000);

  it('keeps route null across sealed bundle tamper classes and allocates a new snapshot', async () => {
    const fixture = await createFixture();
    try {
      await executeFixture(fixture);
      const publicationRoot = path.join(fixture.dataRoot, '.asd/context/recipe-publications');
      const activePath = path.join(publicationRoot, 'active.json');
      const originalRoute = await readJson(activePath);
      const originalSnapshotId = String(originalRoute.snapshotId);
      const originalSnapshotRoot = path.join(publicationRoot, 'snapshots', originalSnapshotId);
      const candidateManifestPath = path.join(
        originalSnapshotRoot,
        'data/candidate-data-manifest.json'
      );
      const candidateManifest = await readJson(candidateManifestPath);
      const recipeFile = (candidateManifest.files as Array<{ relativePath: string }>).find((row) =>
        row.relativePath.startsWith('Alembic/recipes/')
      )?.relativePath;
      const vectorFile = (candidateManifest.files as Array<{ relativePath: string }>).find(
        (row) =>
          row.relativePath.includes('/recipe-vector-generations/') &&
          row.relativePath.includes('/store/')
      )?.relativePath;
      if (!recipeFile || !vectorFile) {
        throw new Error('fixture public Recipe/vector file missing');
      }
      await makeTreeWritable(originalSnapshotRoot);
      const operationRoot = path.join(
        fixture.dataRoot,
        'strict-production/operations/strict-integration-run'
      );
      const checkpointPath = path.join(operationRoot, 'strict-production.checkpoint.json');
      const checkpointBytes = await fsp.readFile(checkpointPath);
      const journalPath = path.join(operationRoot, 'strict-production.journal.jsonl');
      const rows = (await fsp.readFile(journalPath, 'utf8'))
        .trim()
        .split('\n')
        .map((row) => JSON.parse(row) as { state: string });
      const sealedIndex = rows.findIndex((row) => row.state === 'CANDIDATE_DATA_SEALED');
      expect(sealedIndex).toBeGreaterThan(0);
      await fsp.writeFile(
        journalPath,
        `${rows
          .slice(0, sealedIndex + 1)
          .map((row) => JSON.stringify(row))
          .join('\n')}\n`
      );
      const tamperPaths = [
        path.join(originalSnapshotRoot, 'data', recipeFile),
        candidateManifestPath,
        path.join(originalSnapshotRoot, 'final-coverage.json'),
        path.join(originalSnapshotRoot, 'serving-snapshot-validation.json'),
        path.join(originalSnapshotRoot, 'data', vectorFile),
      ];
      const originalBytes = new Map(
        await Promise.all(
          tamperPaths.map(async (filePath) => [filePath, await fsp.readFile(filePath)] as const)
        )
      );
      for (const tamperPath of tamperPaths) {
        await fsp.writeFile(checkpointPath, checkpointBytes);
        for (const [filePath, bytes] of originalBytes) {
          await fsp.chmod(filePath, 0o600);
          await fsp.writeFile(filePath, bytes);
        }
        await fsp.rm(activePath, { force: true });
        await fsp.appendFile(tamperPath, '\nTAMPERED\n');
        await expect(executeFixture(fixture), tamperPath).rejects.toThrow(
          'STRICT_PUBLIC_SNAPSHOT_INVALIDATED'
        );
        await expect(fsp.stat(activePath)).rejects.toMatchObject({ code: 'ENOENT' });
      }

      const repaired = await executeFixture(fixture);
      expect(repaired).toMatchObject({ status: 'FINALIZED' });
      const repairedRoute = await readJson(activePath);
      expect(repairedRoute.snapshotId).not.toBe(originalSnapshotId);
      expect(repairedRoute.snapshotId).toMatch(/^snapshot-[a-f0-9]{64}-[a-f0-9-]{36}$/u);
      const repairedSnapshotRoot = path.join(
        publicationRoot,
        'snapshots',
        String(repairedRoute.snapshotId)
      );
      await expect(
        readJson(path.join(repairedSnapshotRoot, 'manifest.json'))
      ).resolves.toMatchObject({
        manifestHash: repairedRoute.servingSnapshotManifestHash,
      });
      await expect(
        readJson(path.join(repairedSnapshotRoot, 'data/candidate-data-manifest.json'))
      ).resolves.toMatchObject({
        schemaVersion: 1,
      });
      await expect(
        fsp.stat(path.join(publicationRoot, 'snapshots', originalSnapshotId))
      ).resolves.toBeDefined();
      await persistRequestedEvidence(
        operationRoot,
        fixture.dataRoot,
        fixture.agentService.dispositionReviewInvocations
      );
    } finally {
      fixture.database.close();
    }
  }, 30_000);

  it('rejects a wrong project binding before marker installation or destructive reset', async () => {
    const fixture = await createFixture({ authorizationProjectIdentityHash: sha('wrong-project') });
    try {
      const resetSentinel = path.join(fixture.dataRoot, 'candidate-cache/sentinel.json');
      await fsp.mkdir(path.dirname(resetSentinel), { recursive: true });
      await fsp.writeFile(resetSentinel, '{}\n');
      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_AUTHORIZATION_PROJECT_IDENTITY_MISMATCH'
      );
      await expect(fsp.stat(resetSentinel)).resolves.toBeDefined();
      await expect(
        fsp.stat(path.join(fixture.dataRoot, '.asd/context/recipe-publications/marker.json'))
      ).rejects.toMatchObject({ code: 'ENOENT' });
    } finally {
      fixture.database.close();
    }
  });

  it('fails on artifact drift before creating an operation root or touching the reset target', async () => {
    const fixture = await createFixture();
    const sentinel = path.join(fixture.dataRoot, 'candidate-cache/sentinel.json');
    const operationRoot = path.join(
      fixture.dataRoot,
      'strict-production/operations/strict-integration-run'
    );
    try {
      await fsp.mkdir(path.dirname(sentinel), { recursive: true });
      await fsp.writeFile(sentinel, '{}\n');
      await fsp.appendFile(fixture.runtimeArtifactCorePath, Buffer.from('tamper'));

      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_RUNTIME_ARTIFACT_HASH_MISMATCH'
      );
      await expect(fsp.readFile(sentinel, 'utf8')).resolves.toBe('{}\n');
      await expect(fsp.stat(operationRoot)).rejects.toMatchObject({ code: 'ENOENT' });
    } finally {
      fixture.database.close();
    }
  });

  it('rejects a changed sanitized config receipt on persisted finalized replay', async () => {
    const fixture = await createFixture();
    try {
      await executeFixture(fixture);
      process.env.ALEMBIC_AI_PROXY = 'http://runtime-proxy.invalid';
      await expect(executeFixture(fixture)).rejects.toThrow(
        'STRICT_RUNTIME_LOAD_RECEIPT_RESUME_MISMATCH'
      );
    } finally {
      delete process.env.ALEMBIC_AI_PROXY;
      fixture.database.close();
    }
  });
});

async function readJson(filePath: string): Promise<Record<string, unknown>> {
  return JSON.parse(await fsp.readFile(filePath, 'utf8')) as Record<string, unknown>;
}

function withoutKey(value: Record<string, unknown>, key: string): Record<string, unknown> {
  const { [key]: _omitted, ...rest } = value;
  return rest;
}

async function executeFixture(fixture: Awaited<ReturnType<typeof createFixture>>) {
  const previous = {
    ALEMBIC_AI_MODEL: process.env.ALEMBIC_AI_MODEL,
    ALEMBIC_AI_PROVIDER: process.env.ALEMBIC_AI_PROVIDER,
    ALEMBIC_RUNTIME_ARTIFACT_MANIFEST_PATH: process.env.ALEMBIC_RUNTIME_ARTIFACT_MANIFEST_PATH,
  };
  process.env.ALEMBIC_AI_PROVIDER = 'fixture';
  process.env.ALEMBIC_AI_MODEL = 'fixture-writer';
  process.env.ALEMBIC_RUNTIME_ARTIFACT_MANIFEST_PATH = fixture.runtimeArtifactManifestPath;
  try {
    return await executeRecipePipelineJob({
      args: {
        strictProduction: {
          schemaVersion: 1,
          authorizationReceiptHash: fixture.authorizationHash,
          authorizationReceiptPath: fixture.authorizationReceiptPath,
          runId: fixture.runId,
        },
      },
      container: fixture.container,
      jobId: 'strict-integration-job',
      kind: 'bootstrap',
      logger: fixture.logger,
      source: 'http',
    });
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function persistRequestedEvidence(
  operationRoot: string,
  dataRoot: string,
  dispositionReviewInvocations: readonly {
    readonly prompt: string;
    readonly reply: string;
    readonly runId: string;
  }[]
): Promise<void> {
  const evidenceRoot = process.env.STRICT_EVIDENCE_DIR?.trim();
  if (!evidenceRoot) {
    return;
  }
  await removeEvidenceRoot(evidenceRoot);
  await fsp.mkdir(evidenceRoot, { recursive: true });
  const publicationRoot = path.join(dataRoot, '.asd/context/recipe-publications');
  const route = await readJson(path.join(publicationRoot, 'active.json'));
  const snapshotRoot = path.join(publicationRoot, 'snapshots', String(route.snapshotId));
  const candidateDataManifest = await readJson(
    path.join(snapshotRoot, 'data/candidate-data-manifest.json')
  );
  const checkpoint = await readJson(path.join(operationRoot, 'strict-production.checkpoint.json'));
  const terminalReviews = (
    readRecord(readRecord(checkpoint.privateCorpusContent)).expressionTerminalRows as Array<
      Record<string, unknown>
    >
  )
    .flatMap((terminal) => {
      const review = readRecord(terminal.dispositionReview);
      return Object.keys(review).length > 0
        ? [
            {
              expressionId: terminal.expressionId,
              reviewReceiptId: review.reviewReceiptId,
              receiptHash: review.receiptHash,
              invocationId: readRecord(review.reviewer).invocationId,
              outputHash: readRecord(review.reviewer).outputHash,
            },
          ]
        : [];
    })
    .sort((left, right) => String(left.expressionId).localeCompare(String(right.expressionId)));
  const invocationRecords = dispositionReviewInvocations.map((invocation, index) => ({
    sequence: index + 1,
    agentRunId: invocation.runId,
    prompt: invocation.prompt,
    promptHash: hashCanonicalJson(invocation.prompt),
    reply: invocation.reply,
    responseOutputHash: hashCanonicalJson(invocation.reply),
  }));
  const reviewerConservation = {
    schemaVersion: 1,
    invocationCount: invocationRecords.length,
    terminalReviewCount: terminalReviews.length,
    distinctAgentRunCount: new Set(invocationRecords.map((row) => row.agentRunId)).size,
    distinctResponseOutputHashCount: new Set(invocationRecords.map((row) => row.responseOutputHash))
      .size,
    invocationRecords,
    terminalReviews,
    unmatchedInvocationOutputHashes: invocationRecords
      .map((row) => row.responseOutputHash)
      .filter((outputHash) => !terminalReviews.some((row) => row.outputHash === outputHash)),
    unmatchedTerminalOutputHashes: terminalReviews
      .map((row) => row.outputHash)
      .filter(
        (outputHash) => !invocationRecords.some((row) => row.responseOutputHash === outputHash)
      ),
  };
  await Promise.all([
    fsp.copyFile(
      path.join(operationRoot, 'strict-production.runtime-report.json'),
      path.join(evidenceRoot, 'runtime-report.json')
    ),
    fsp.copyFile(
      path.join(operationRoot, 'strict-production.journal.jsonl'),
      path.join(evidenceRoot, 'journal.jsonl')
    ),
    fsp.copyFile(
      path.join(operationRoot, 'strict-production.checkpoint.json'),
      path.join(evidenceRoot, 'checkpoint.json')
    ),
    fsp.cp(path.join(operationRoot, 'prepared-rows'), path.join(evidenceRoot, 'prepared-rows'), {
      recursive: true,
    }),
    fsp.copyFile(
      path.join(publicationRoot, 'active.json'),
      path.join(evidenceRoot, 'public-route.json')
    ),
    fsp.copyFile(path.join(publicationRoot, 'marker.json'), path.join(evidenceRoot, 'marker.json')),
    fsp.cp(publicationRoot, path.join(evidenceRoot, 'recipe-publications'), { recursive: true }),
  ]);
  const metadataFiles = [
    'candidate-coverage.json',
    'g4-receipt.json',
    'final-coverage.json',
    'serving-snapshot-validation.json',
    'lineage.json',
    'manifest.json',
  ];
  const probe = {
    schemaVersion: 1,
    snapshotId: route.snapshotId,
    routeHash: hashCanonicalJson(route),
    candidateDataManifestHash: candidateDataManifest.manifestHash,
    dataFiles: candidateDataManifest.files,
    metadataFiles: await Promise.all(
      metadataFiles.map(async (relativePath) => ({
        relativePath,
        byteHash: `sha256:${createHash('sha256')
          .update(await fsp.readFile(path.join(snapshotRoot, relativePath)))
          .digest('hex')}`,
      }))
    ),
  };
  await fsp.writeFile(
    path.join(evidenceRoot, 'public-bundle-probe.json'),
    `${JSON.stringify(probe, null, 2)}\n`
  );
  await fsp.writeFile(
    path.join(evidenceRoot, 'reviewer-invocations.json'),
    `${JSON.stringify(reviewerConservation, null, 2)}\n`
  );
}

async function removeEvidenceRoot(evidenceRoot: string): Promise<void> {
  const pendingDirectories = [evidenceRoot];
  while (pendingDirectories.length > 0) {
    const currentDirectory = pendingDirectories.pop();
    if (!currentDirectory) {
      continue;
    }
    try {
      await fsp.chmod(currentDirectory, 0o755);
      const entries = await fsp.readdir(currentDirectory, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          pendingDirectories.push(path.join(currentDirectory, entry.name));
        }
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        continue;
      }
      throw error;
    }
  }
  await fsp.rm(evidenceRoot, { force: true, recursive: true });
}

type IndependentMode =
  | 'pass'
  | 'reject'
  | 'narrow-generic'
  | 'narrow-covered'
  | 'duplicate'
  | 'merge'
  | 'narrow-duplicate'
  | 'narrow-merge'
  | 'narrow'
  | 'malformed'
  | 'mixed'
  | 'repaired'
  | 'exhausted';

interface StrictFixtureOptions {
  readonly authorizationProjectIdentityHash?: string;
  readonly dispositionReviewerMode?:
    | 'pass'
    | 'missing'
    | 'malformed'
    | 'tool-calling'
    | 'reject'
    | 'stale'
    | 'rebound'
    | 'reused';
  readonly producerMode?: 'proposals' | 'zero' | 'no-hypothesis';
  readonly reviewerMode?: IndependentMode;
  readonly modelFault?: 'same' | 'unknown' | 'fallback' | 'switch' | 'unconfirmed';
}

async function createFixture(options: StrictFixtureOptions = {}, ownedRoots = roots) {
  const { root, projectRoot, dataRoot, sourceConfigBytes } =
    await createStrictFixtureProject(ownedRoots);
  const folderId = 'folder-strict-main';
  const projectScope = createProjectDescriptor({
    controlRoot: root,
    dataRoot,
    projectId: 'project-strict-main',
    projectScopeId: 'scope-strict-main',
    currentFolderId: folderId,
    folders: [{ id: folderId, path: projectRoot }],
  });
  const resolver = new WorkspaceResolver({
    projectRoot,
    projectScope,
    currentFolderId: folderId,
  });
  const runtimeArtifactFixture = await writeRuntimeFixture(root);
  const database = new Database(path.join(dataRoot, 'main.sqlite'));
  const agentService = createStrictFixtureAgentService(options, dataRoot);
  const semanticReviewRuntimeFactory = new StrictSemanticReviewRuntimeFactory({
    dataRoot,
    provider: agentService,
  });
  // 走正式的双通道工厂。两个受控 provider 模拟线上的响应外壳，工具与存储仍用真实宿主。
  const endpoint = 'https://strict.fixture.invalid/v1';
  const route = (modelId: string, artifactHash: string): StrictModelRouteV1 => ({
    providerId: 'fixture',
    modelId,
    canonicalModelId: modelId,
    modelVersion: `${modelId}-snapshot`,
    artifactHash,
    deploymentHash: modelDeploymentHashV1('fixture', endpoint),
  });
  const pins = {
    schemaVersion: 1 as const,
    producer: route('fixture-writer', sha('strict-model')),
    reviewer: route(
      'fixture-reviewer',
      sha(options.modelFault === 'same' ? 'strict-model' : 'strict-critic')
    ),
  };
  const pending = new Map<string, () => Promise<string>>();
  const calls: string[] = [];
  let active = true;
  const provider = (binding: StrictModelRouteV1) => ({
    name: 'fixture',
    model: binding.modelId,
    baseUrl: endpoint,
    async chatWithTools(prompt: string) {
      calls.push(binding.modelId);
      const run = pending.get(prompt);
      const response = run
        ? { text: await run(), functionCalls: [] }
        : await agentService.chatWithTools(prompt);
      const isReview = Boolean(run) && binding === pins.reviewer;
      if (isReview && options.modelFault === 'switch') {
        active = false;
      }
      if (isReview && options.modelFault === 'unconfirmed') {
        return response;
      }
      return {
        ...response,
        executionModel: {
          providerId: 'fixture',
          requestModelId: binding.modelId,
          servedModelId:
            isReview && options.modelFault === 'fallback'
              ? pins.producer.modelVersion
              : binding.modelVersion,
          deploymentHash: binding.deploymentHash,
        },
      };
    },
  });
  const writer = provider(pins.producer);
  const factory = new StrictModelExecutionFactory({
    dataRoot,
    currentProducer: () => writer,
    active: () => active,
    createReviewer: () => provider(pins.reviewer),
    createService: (checked) => ({
      async run(input) {
        const token = `invocation-${calls.length}`;
        const isReview = input.message.metadata?.task === 'strict-independent-value-review';
        expect(checked.model).toBe(isReview ? 'fixture-reviewer' : 'fixture-writer');
        let result: Awaited<ReturnType<typeof agentService.run>> | undefined;
        pending.set(token, async () => {
          result = await agentService.run({ ...input });
          return result.reply;
        });
        try {
          await checked.chatWithTools(token);
          if (!result) {
            throw new Error('fixture model did not dispatch');
          }
          return result;
        } finally {
          pending.delete(token);
        }
      },
    }),
  });
  const embedProvider = createFixtureEmbedProvider();
  const services = new Map<string, unknown>([
    ['database', database],
    ['agentService', agentService],
    ['strictModelExecutionFactory', factory],
    ['strictSemanticReviewRuntimeFactory', semanticReviewRuntimeFactory],
  ]);
  const container = {
    singletons: {
      _projectRoot: projectRoot,
      _workspaceResolver: resolver,
      _embedProvider: embedProvider,
      aiProvider: writer,
    },
    get(name: string) {
      if (!services.has(name)) {
        throw new Error(`fixture service missing:${name}`);
      }
      return services.get(name);
    },
  } as unknown as ServiceContainer;
  const runId = 'strict-integration-run';
  const authorizationReceiptPath = `strict-production/authorizations/${runId}.json`;
  const projectIdentityHash = resolveMainCertifiedProjectScopeHash({
    analysisScope: resolveProjectScopeAnalysisContext(container),
    projectRoot,
  });
  const semantic = {
    schemaVersion: 1 as const,
    runId,
    projectRoot,
    dataRoot,
    operationRoot: `strict-production/operations/${runId}`,
    publicRoutePath: 'public/active.json',
    expectedPublicRouteHash: null,
    pcfBaselineReceiptHash: sha('pcf-baseline'),
    runtimeArtifacts: {
      manifestContentHash: runtimeArtifactFixture.manifestContentHash,
      manifestHash: runtimeArtifactFixture.manifest.manifestHash,
      manifestSymbol: 'controller:runtime-artifact-manifest' as const,
    },
    reset: { relativePaths: ['candidate-cache'], tables: [] },
    planning: {
      factQueryFamilies: factFamilies(),
      modelHash: sha('strict-model'),
      ...(options.modelFault === 'unknown' ? {} : { modelRoutes: pins }),
      promptHash: sha('strict-prompt'),
      strictConfig: strictConfig(),
      reviewer: {
        calibrationReceiptHash: sha('calibration'),
        identity: { provider: 'fixture', model: 'fixture-reviewer', method: 'frozen-evidence' },
      },
    },
    privateCorpus: {
      projectIdentityHash: options.authorizationProjectIdentityHash ?? projectIdentityHash,
      acceptedMigrationBundleSemanticHash: hashCanonicalJson(readAlembicMigrationBundleManifest()),
      credentialLocationSymbol: 'env:STRICT_FIXTURE_ONLY',
    },
  };
  const authorizationHash = hashCanonicalJson(semantic);
  await fsp.mkdir(path.dirname(path.join(dataRoot, authorizationReceiptPath)), {
    recursive: true,
  });
  await fsp.writeFile(
    path.join(dataRoot, authorizationReceiptPath),
    `${JSON.stringify({ ...semantic, authorizationHash })}\n`
  );
  return {
    agentService,
    modelCalls: calls,
    authorizationHash,
    authorizationReceiptPath,
    container,
    dataRoot,
    database,
    logger: { info() {}, warn() {}, error() {} },
    projectIdentityHash,
    runId,
    runtimeArtifactCorePath: runtimeArtifactFixture.coreArtifactPath,
    runtimeArtifactManifestHash: runtimeArtifactFixture.manifest.manifestHash,
    runtimeArtifactManifestPath: runtimeArtifactFixture.manifestPath,
    restartSemanticReviewFactory() {
      services.set(
        'strictSemanticReviewRuntimeFactory',
        new StrictSemanticReviewRuntimeFactory({
          dataRoot,
          provider: agentService,
        })
      );
    },
    sourceConfigBytes,
  };
}

async function createStrictFixtureProject(ownedRoots: string[]) {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'alembic-strict-facade-'));
  ownedRoots.push(root);
  const projectRoot = path.join(root, 'project');
  const dataRoot = path.join(root, 'data');
  await fsp.mkdir(path.join(projectRoot, 'src'), { recursive: true });
  await fsp.mkdir(path.join(dataRoot, '.asd'), { recursive: true });
  const sourceConfigBytes = `${JSON.stringify({
    provider: 'fixture',
    model: 'fixture-embedding-v1',
    credentialLocationSymbol: 'env:STRICT_FIXTURE_ONLY',
    semanticReviewTrust: createSemanticReviewTrustEnrollmentAuthorization({ dataRoot }),
  })}\n`;
  await fsp.writeFile(path.join(dataRoot, '.asd/config.json'), sourceConfigBytes);
  await fsp.writeFile(
    path.join(projectRoot, 'src/index.ts'),
    [
      'export interface Result<T> { value: T; }',
      'export async function load(): Promise<Result<string>> {',
      "  try { return { value: 'strict' }; } catch (error) { throw error; }",
      '}',
    ].join('\n')
  );
  await fsp.writeFile(
    path.join(projectRoot, 'src/adapter.ts'),
    [
      "import type { Result } from './index.js';",
      'export class StrictAdapter {',
      '  convert(value: string): Result<string> { return { value }; }',
      '}',
    ].join('\n')
  );
  return { root, projectRoot, dataRoot, sourceConfigBytes };
}

function createStrictFixtureAgentService(
  options: StrictFixtureOptions,
  dataRoot: string
): DeterministicStrictAgentService {
  return new DeterministicStrictAgentService(
    options.producerMode ?? 'proposals',
    options.reviewerMode ?? 'pass',
    options.dispositionReviewerMode ?? 'pass',
    async () => {
      const initReceipt = await readJson(
        path.join(
          dataRoot,
          'strict-production/operations/strict-integration-run',
          'strict-private-revision-init-receipt.json'
        )
      );
      const corpusDatabase = new Database(
        path.join(
          dataRoot,
          '.asd/context/recipe-runs/strict-integration-run/corpora',
          String(initReceipt.revisionId),
          '.asd/alembic.db'
        ),
        {
          readonly: true,
          fileMustExist: true,
        }
      );
      try {
        const row = corpusDatabase
          .prepare('SELECT COUNT(*) AS count FROM knowledge_entries')
          .get() as { count: number };
        if (row.count !== 0) {
          throw new Error(`fixture admission performed an early write:${row.count}`);
        }
      } finally {
        corpusDatabase.close();
      }
    }
  );
}

function createFixtureEmbedProvider() {
  return {
    describeCapabilities() {
      return {
        provider: 'fixture',
        model: 'fixture-embedding-v1',
        dimension: 3,
        inputKinds: ['query', 'document'] as const,
        batchSupported: true,
        normalization: 'not-normalized' as const,
        formatProfile: 'symmetric' as const,
      };
    },
    async embedQuery(value: string) {
      return [Math.max(1, value.length), 1, 0];
    },
    async embedDocuments(values: readonly string[]) {
      return values.map((value) => [Math.max(1, value.length), 1, 0]);
    },
    async embed(value: string | string[]) {
      const vector = (text: string) => [Math.max(1, text.length), 1, 0];
      return Array.isArray(value) ? value.map(vector) : vector(value);
    },
  };
}

class DeterministicStrictAgentService {
  readonly name = 'fixture';
  readonly model = 'fixture-reviewer';
  networkRequestCount = 0;
  admissionNoWriteObserved = false;
  independentCalls = 0;
  readonly dispositionReviewInvocations: Array<{
    readonly prompt: string;
    readonly reply: string;
    readonly runId: string;
  }> = [];

  constructor(
    private readonly producerMode: 'proposals' | 'zero' | 'no-hypothesis',
    public reviewerMode: IndependentMode,
    private dispositionReviewerMode: NonNullable<StrictFixtureOptions['dispositionReviewerMode']>,
    private readonly assertAdmissionNoWrite: () => Promise<void>
  ) {}

  setDispositionReviewerMode(
    mode: NonNullable<StrictFixtureOptions['dispositionReviewerMode']>
  ): void {
    this.dispositionReviewerMode = mode;
  }

  async chatWithTools(compiledPrompt: string) {
    const parsed = JSON.parse(compiledPrompt) as {
      readonly payload: {
        readonly schemaVersion: number;
        readonly semanticRequest: {
          readonly requestHash: string;
          readonly contextHash: string;
          readonly reviewKind: string;
          readonly proposedDispositionHash: string;
          readonly evidence: readonly { readonly evidenceEntryId: string }[];
          readonly calibration: {
            readonly axes: readonly { readonly axisId: string }[];
          };
        };
      };
    };
    const semanticRequest = parsed.payload.semanticRequest;
    const compiledPromptHash = `sha256:${createHash('sha256')
      .update(compiledPrompt)
      .digest('hex')}`;
    const requestHash = hashCanonicalJson({
      ...parsed.payload,
      compiledPrompt,
      compiledPromptHash,
    });
    const evidenceEntryIds = semanticRequest.evidence.map((row) => row.evidenceEntryId);
    const axisIds = semanticRequest.calibration.axes.map((axis) => axis.axisId);
    const output = {
      schemaVersion: parsed.payload.schemaVersion,
      requestHash,
      compiledPromptHash,
      semanticRequestHash: semanticRequest.requestHash,
      contextHash: semanticRequest.contextHash,
      reviewKind: semanticRequest.reviewKind,
      proposedDispositionHash: semanticRequest.proposedDispositionHash,
      verdict: this.dispositionReviewerMode === 'reject' ? 'reject' : 'pass',
      reasonCode: `fixture-independent-disposition-pass:${semanticRequest.reviewKind}`,
      axisDecisions: axisIds.map((axisId) => ({
        axisId,
        verdict: 'pass',
        score: 0.95,
        reasonCode: `PASS:${axisId}`,
        evidenceEntryIds,
      })),
      evidenceFindings: evidenceEntryIds.map((evidenceEntryId) => ({
        evidenceEntryId,
        axisIds,
        finding: 'The authenticated production evidence covers the complete strict denominator.',
        supportsVerdict: true,
      })),
    };
    if (this.dispositionReviewerMode === 'stale') {
      output.contextHash = sha('fixture-stale-fixpoint');
    }
    if (this.dispositionReviewerMode === 'rebound') {
      output.proposedDispositionHash = sha('fixture-rebound-proposal');
    }
    let reply =
      this.dispositionReviewerMode === 'missing'
        ? ''
        : this.dispositionReviewerMode === 'malformed'
          ? 'not-json'
          : JSON.stringify(output);
    if (this.dispositionReviewerMode === 'reused' && this.dispositionReviewInvocations[0]) {
      reply = this.dispositionReviewInvocations[0].reply;
    }
    const runId = `fixture-disposition-review-${this.dispositionReviewInvocations.length + 1}`;
    this.dispositionReviewInvocations.push({ prompt: compiledPrompt, reply, runId });
    return {
      text: reply,
      functionCalls:
        this.dispositionReviewerMode === 'tool-calling'
          ? [{ id: 'fixture-tool-call', name: 'knowledge', args: {} }]
          : [],
      finishReason: 'stop',
    };
  }

  async run(input: Record<string, unknown>) {
    const metadata = readRecord(readRecord(input.message).metadata);
    if (metadata.task === 'strict-plan-cognition') {
      return this.runPlanCognition(input);
    }
    if (metadata.task === 'strict-independent-value-review') {
      return this.runIndependentValueReview(input);
    }
    if (metadata.task === 'strict-production') {
      return this.runStrictProduction(input);
    }
    throw new Error(`fixture unexpected Agent task:${String(metadata.task)}`);
  }

  private runPlanCognition(input: Record<string, unknown>) {
    const strictContext = readRecord(
      readRecord(readRecord(input.context).promptContext).strictPlanContext
    );
    return agentResult(JSON.stringify(planIntent(strictContext)), 'plan-selection');
  }

  private async runIndependentValueReview(input: Record<string, unknown>) {
    await this.assertAdmissionNoWrite();
    this.admissionNoWriteObserved = true;
    this.independentCalls++;
    const mode =
      this.reviewerMode === 'repaired'
        ? this.independentCalls === 1
          ? 'narrow'
          : 'pass'
        : this.reviewerMode === 'exhausted'
          ? 'narrow'
          : this.reviewerMode === 'mixed'
            ? this.independentCalls === 1
              ? 'duplicate'
              : 'pass'
            : this.reviewerMode;
    if (mode === 'malformed') {
      return agentResult('no valid review', 'plan-selection');
    }
    const prompt = String(readRecord(input.message).content ?? '');
    const slice = /--- (E-\d+) (.+?):(\d+)-(\d+) blob=/u.exec(prompt);
    if (!slice) {
      throw new Error('fixture reviewer source slice missing');
    }
    return agentResult(
      JSON.stringify({
        axes: [
          'entailment',
          'contradiction-free',
          'project-specificity',
          'actionability',
          'scope-correctness',
          'retrieval-fitness',
        ].map((axis) => ({
          axis,
          verdict: mode.startsWith('narrow') && axis === 'entailment' ? 'narrow' : 'pass',
          score: mode.startsWith('narrow') && axis === 'entailment' ? 1 : 2,
          reasonCode: 'frozen-source-entails-projection',
          evidenceEntryIds: [slice[1]],
        })),
        noveltyDecision:
          mode === 'reject' || mode === 'narrow-generic'
            ? 'known-general'
            : mode === 'narrow-covered'
              ? 'not-novel'
              : 'novel-project-specific',
        duplicateDecision: mode.endsWith('duplicate')
          ? 'duplicate'
          : mode.endsWith('merge')
            ? 'merge'
            : 'no-match',
        citedLines: [`${slice[2]}:${slice[3]}`],
      }),
      'plan-selection'
    );
  }

  private async runStrictProduction(input: Record<string, unknown>) {
    const port = readRecord(readRecord(input.context).strategyContext)
      .strictProduction as StrictRuntimeFixturePort;
    const baselineEpoch = port.readAnalysisEpoch();
    const baselinePopulation = latestFixturePopulation(
      baselineEpoch,
      'fixture strict population missing'
    );
    const first = baselinePopulation.observations[0];
    if (!first) {
      throw new Error('fixture strict observation missing');
    }
    const canonicalSubjectRef = port.eligibleSubjects[0];
    if (!canonicalSubjectRef) {
      throw new Error('fixture strict subject missing');
    }
    const retry = await port.validateAnalystResult(
      {
        epoch: buildFixtureAnalystEpoch(
          baselinePopulation,
          port.readAnalystAuthority(),
          this.producerMode !== 'no-hypothesis'
        ),
        expansions: [
          {
            purpose: 'counterexample',
            factFamilyId: 'strict-counterexample',
            capabilityId: 'tree-sitter-query',
            canonicalSubjectRef,
            analysisScale: 'file',
            reasonCode: 'fixture-second-file-counterexample',
          },
        ],
      },
      baselineEpoch
    );
    if (readRecord(retry).action !== 'analysis_retry') {
      throw new Error('fixture strict retry missing');
    }
    const expandedEpoch = port.readAnalysisEpoch();
    const expandedPopulation = latestFixturePopulation(
      expandedEpoch,
      'fixture strict expanded population missing'
    );
    if (expandedEpoch.epoch !== 2) {
      throw new Error('fixture strict expanded population missing');
    }
    const settled = await port.validateAnalystResult(
      {
        epoch: buildFixtureAnalystEpoch(
          expandedPopulation,
          port.readAnalystAuthority(),
          this.producerMode !== 'no-hypothesis'
        ),
      },
      expandedEpoch
    );
    if (readRecord(settled).action !== 'pass') {
      throw new Error('fixture strict fixpoint missing');
    }
    await this.reviewStrictProducer(port);
    return agentResult('{"strictProduction":"completed"}', 'generate-dimension');
  }

  private async reviewStrictProducer(port: StrictRuntimeFixturePort): Promise<void> {
    const producer = port.buildProducerInput();
    const evidenceEntryId = producer.evidence.entries[0]?.evidenceEntryId;
    if (!evidenceEntryId) {
      throw new Error('fixture producer evidence missing');
    }
    const firstCell = port.eligibleCells[0];
    if (!firstCell) {
      throw new Error('fixture eligible cell missing');
    }
    const producerLineage = producer.lineages[0];
    const zeroReasonCode = 'complete-investigation-found-no-durable-pattern';
    const zeroDispositionReview =
      this.producerMode === 'zero' && producerLineage
        ? createFixtureDispositionReview({
            authority: port.readAnalystAuthority(),
            currentAnalysisFixpointHash: producerLineage.analysisFixpointHash,
            populationHash: producerLineage.populationHash,
            proposal: {
              reviewKind: 'producer-non-draft',
              populationHash: producerLineage.populationHash,
              hypothesisId: producerLineage.hypothesis.hypothesisId,
              expression: null,
              zeroDisposition: {
                reasonCode: zeroReasonCode,
                terminalFate: 'reviewed-non-draft',
              },
            },
            reviewKind: 'producer-non-draft',
            suffix: 'producer-zero',
          })
        : null;
    // 只有这些夹具显式提交带不同表达式 ID 的真实修订版本。通常的 narrow 场景没有子版本。
    const revisions =
      this.reviewerMode === 'repaired' ? 1 : this.reviewerMode === 'exhausted' ? 2 : 0;
    for (let i = 0; i < revisions; i++) {
      await port.reviewProducerResult({
        expressionSets: [
          {
            hypothesisId: 'hypothesis-strict-main',
            proposals: [
              {
                expressionId: `expression-prior-${i}`,
                kind: 'draft',
                authored: {
                  ...authoredProjection(firstCell.moduleId, firstCell.dimensionId, evidenceEntryId),
                  title: `Initial proposal ${i}`,
                },
              },
            ],
            zeroDisposition: null,
          },
        ],
      });
    }
    await port.reviewProducerResult({
      expressionSets:
        this.producerMode === 'no-hypothesis'
          ? []
          : [
              {
                hypothesisId: 'hypothesis-strict-main',
                proposals:
                  this.producerMode === 'proposals'
                    ? port.eligibleCells.map((cell) => ({
                        expressionId: `expression-${cell.moduleId}-${cell.dimensionId}`,
                        kind: 'draft' as const,
                        authored: authoredProjection(
                          cell.moduleId,
                          cell.dimensionId,
                          evidenceEntryId
                        ),
                      }))
                    : [],
                zeroDisposition:
                  this.producerMode === 'zero'
                    ? {
                        reasonCode: zeroReasonCode,
                        authored: authoredProjection(
                          firstCell.moduleId,
                          firstCell.dimensionId,
                          evidenceEntryId
                        ),
                        dispositionReview: zeroDispositionReview,
                      }
                    : null,
              },
            ],
    });
  }
}

function buildFixtureAnalystEpoch(
  population: StrictFixturePopulation,
  authority: ReturnType<StrictRuntimeFixturePort['readAnalystAuthority']>,
  includeHypothesis = true
) {
  const observations = population.observations;
  const first = observations[0];
  const firstFactId = first?.factIds[0];
  if (includeHypothesis && !firstFactId) {
    throw new Error('fixture strict observation fact missing');
  }
  const { clusters, clusterInputs } = buildFixtureMechanismClusters(observations);
  const clusterSet = canonicalizeKnowledgeClustersV1(population, {
    clusters: clusterInputs,
    nonClusteredDispositions: [],
  });
  const currentAnalysisFixpointHash = createAnalysisReviewContextHashV1({
    finalExpandedScheduleHash: authority.finalExpandedSchedule.finalExpandedScheduleHash,
    terminalObligations: authority.terminalObligations,
    populationHashes: [population.populationHash],
    clusterSetHashes: [clusterSet.clusterSetHash],
  });
  const clusterByMechanism = new Map(
    clusterSet.clusters.map((cluster) => [cluster.mechanismKey, cluster] as const)
  );
  const dispositionReviews: KnowledgeDispositionReviewV1[] = [];
  const inductionInputs = [...clusters.entries()].map(([mechanismKey, rows], index) => {
    const cluster = clusterByMechanism.get(mechanismKey);
    if (!cluster) {
      throw new Error(`fixture cluster authority missing:${mechanismKey}`);
    }
    if (index === 0 && includeHypothesis) {
      return {
        mechanismKey,
        mode: rows.length === 1 ? ('bounded-singleton' as const) : ('recurring' as const),
        hypotheses: [
          {
            hypothesisId: 'hypothesis-strict-main',
            statement: 'The project preserves a typed result boundary.',
            premiseFactIds: [firstFactId],
          },
        ],
      };
    }
    const zeroHypothesisReason = 'insufficient-evidence' as const;
    const zeroReview = createFixtureDispositionReview({
      authority,
      currentAnalysisFixpointHash,
      populationHash: population.populationHash,
      proposal: {
        reviewKind: 'zero-hypothesis',
        populationHash: population.populationHash,
        clusterHash: hashKnowledgeClusterV1(cluster),
        clusterId: cluster.clusterId,
        observationIds: cluster.observationIds,
        mode: rows.length === 1 ? 'bounded-singleton' : 'recurring',
        zeroHypothesisReason,
      },
      reviewKind: 'zero-hypothesis',
      suffix: `zero-${index}`,
    });
    dispositionReviews.push(zeroReview);
    return {
      mechanismKey,
      mode: rows.length === 1 ? ('bounded-singleton' as const) : ('recurring' as const),
      hypotheses: [],
      zeroHypothesisReason,
      zeroHypothesisDispositionReview: zeroReview,
    };
  });
  const falsificationInputs = [];
  if (includeHypothesis) {
    const counterqueryApplicability = {
      status: 'not-required' as const,
      reasonCode: 'bounded-project-contract',
    };
    const falsificationReview = createFixtureDispositionReview({
      authority,
      currentAnalysisFixpointHash,
      populationHash: population.populationHash,
      proposal: {
        reviewKind: 'falsification',
        populationHash: population.populationHash,
        hypothesisId: 'hypothesis-strict-main',
        enrolledCounterqueryIds: [],
        executions: [],
        counterqueryApplicability,
      },
      reviewKind: 'falsification',
      suffix: 'falsification',
    });
    dispositionReviews.push(falsificationReview);
    falsificationInputs.push({
      hypothesisId: 'hypothesis-strict-main',
      enrolledCounterqueryIds: [],
      executions: [],
      counterqueryApplicability,
      dispositionReview: falsificationReview,
    });
  }
  return {
    currentAnalysisFixpointHash,
    population,
    clusterInputs,
    nonClusteredDispositions: [],
    inductionInputs,
    falsificationInputs,
    hypothesisDispositions: includeHypothesis
      ? [
          {
            hypothesisId: 'hypothesis-strict-main',
            status: 'survived' as const,
          },
        ]
      : [],
    dispositionReviews,
  };
}

function buildFixtureMechanismClusters(observations: StrictFixturePopulation['observations']) {
  const clusters = new Map<string, Array<(typeof observations)[number]>>();
  for (const observation of observations) {
    if (!observation.mechanismKey) {
      throw new Error('Fixture requires a mechanism key');
    }
    const rows = clusters.get(observation.mechanismKey) ?? [];
    rows.push(observation);
    clusters.set(observation.mechanismKey, rows);
  }
  const clusterInputs = [...clusters.entries()].map(([mechanismKey, rows]) => ({
    mechanismKey,
    mechanism: { invariant: mechanismKey },
    observationIds: rows.map((observation) => observation.observationId),
    mechanismEvidenceFactIds: rows.flatMap((observation) => observation.factIds),
    anatomyLensIds: ['error-recovery-concurrency'],
  }));
  return { clusters, clusterInputs };
}

function createFixtureDispositionReview(input: {
  readonly authority: ReturnType<StrictRuntimeFixturePort['readAnalystAuthority']>;
  readonly currentAnalysisFixpointHash: string;
  readonly populationHash: string;
  readonly proposal: Parameters<typeof hashKnowledgeDispositionProposalV1>[0];
  readonly reviewKind: Parameters<typeof createKnowledgeDispositionReviewV1>[0]['reviewKind'];
  readonly suffix: string;
}) {
  return createKnowledgeDispositionReviewV1({
    reviewKind: input.reviewKind,
    currentAnalysisFixpointHash: input.currentAnalysisFixpointHash,
    populationHash: input.populationHash,
    proposedDispositionHash: hashKnowledgeDispositionProposalV1(input.proposal),
    executionReceipts: input.authority.executionReceipts,
    finalExpandedSchedule: input.authority.finalExpandedSchedule,
    terminalObligations: input.authority.terminalObligations,
    producer: createProductionActorIdentityV1({
      providerId: 'fixture',
      modelId: 'fixture-analyst',
      modelVersion: 'strict-v1',
      promptHash: sha(`analyst-prompt:${input.suffix}`),
      runId: 'strict-integration-run',
      invocationId: `fixture-analyst:${input.suffix}`,
      loadReceiptHash: sha('fixture-analyst-load'),
      outputHash: sha(`analyst-output:${input.suffix}`),
    }),
    reviewer: createProductionActorIdentityV1({
      providerId: 'fixture',
      modelId: 'fixture-reviewer',
      modelVersion: 'strict-v1',
      promptHash: sha(`review-prompt:${input.suffix}`),
      runId: 'strict-integration-run',
      invocationId: `fixture-reviewer:${input.suffix}`,
      loadReceiptHash: sha('fixture-reviewer-load'),
      outputHash: sha(`review-output:${input.suffix}`),
    }),
    calibrationReceiptHash: sha('calibration'),
    verdict: 'pass',
    reasonCode: `fixture-independent-${input.suffix}`,
  });
}

interface StrictRuntimeFixturePort {
  eligibleCells: Array<{ cellId: string; moduleId: string; dimensionId: string }>;
  eligibleSubjects: string[];
  readAnalysisEpoch(): {
    epoch: number;
    snapshotHash: string;
    populations: ObservationPopulationV1[];
  };
  readAnalystAuthority(): {
    executionReceipts: FactQueryExecutionReceiptV1[];
    finalExpandedSchedule: FinalExpandedMiningScheduleReceiptV1;
    terminalObligations: Array<{
      obligationId: string;
      disposition: 'matched' | 'inspected-no-pattern' | 'failed' | 'unknown';
      terminalReceiptId: string;
    }>;
  };
  validateAnalystResult(
    source: unknown,
    observedEpoch: { epoch: number; snapshotHash: string }
  ): Promise<unknown>;
  buildProducerInput(): {
    evidence: { entries: Array<{ evidenceEntryId: string }> };
    lineages: Array<{
      analysisFixpointHash: string;
      populationHash: string;
      hypothesis: { hypothesisId: string };
    }>;
  };
  reviewProducerResult(source: unknown): Promise<unknown>;
}

type StrictFixtureAnalysisSnapshot = ReturnType<StrictRuntimeFixturePort['readAnalysisEpoch']>;
type StrictFixturePopulation = StrictFixtureAnalysisSnapshot['populations'][number];

function latestFixturePopulation(
  snapshot: StrictFixtureAnalysisSnapshot,
  missingMessage: string
): StrictFixturePopulation {
  const population = snapshot.populations.at(-1);
  if (!population) {
    throw new Error(missingMessage);
  }
  return population;
}

function planIntent(context: Record<string, unknown>) {
  const projection = readRecord(context.projectContextFacts);
  const modules = Array.isArray(projection.modules)
    ? projection.modules.map((module) => readRecord(module))
    : [];
  const subjectRefs = modules.map(
    (module) => `repo:${String(module.repoId)}:module:${String(module.moduleId)}`
  );
  const families = factFamilies().filter((family) => family.id !== 'strict-counterexample');
  const question = {
    questionId: 'q-strict-main',
    subquestionIds: [],
    anatomyLensIds: [...ANATOMY_LENS_IDS],
    subjectRefs,
    analysisScales: [
      'source-range',
      'symbol',
      'file',
      'module',
      'package',
      'repository',
      'project',
    ],
    capabilityIds: [...new Set(families.map((family) => family.capabilityId))],
    queryFamilyIds: families.map((family) => family.id),
    expectedSupport: ['frozen complete denominator'],
    expectedCounterevidence: ['negative frozen fixture'],
    synthesisTarget: 'strict project patterns',
    uncertainty: 'none outside frozen evidence',
    stopCondition: 'every obligation terminal',
    escalationCondition: 'backend unavailable',
    priority: 'critical',
    budget: {
      initialBreadth: 100,
      expansionReserve: 20,
      counterqueryReserve: 20,
      starvationGuard: 1,
    },
  };
  return {
    generationStage: 'coldStart',
    projectProfile: { primaryLanguage: 'typescript', frameworks: [], moduleCount: modules.length },
    dimensions: [],
    scale: { totalRecipeBudget: 0, depthLevels: ['evidence-bounded-no-floor'] },
    moduleBindings: [],
    plannedNextActions: families.map((family, index) => ({
      tool: family.capabilityId,
      reason: 'execute accepted frozen backend',
      order: index + 1,
      questionId: question.questionId,
      anatomyLensIds: question.anatomyLensIds,
      subjectRefs: question.subjectRefs,
      analysisScales: question.analysisScales,
      capabilityId: family.capabilityId,
      queryFamilyId: family.id,
      expectedSupport: question.expectedSupport,
      expectedCounterevidence: question.expectedCounterevidence,
      synthesisTarget: question.synthesisTarget,
      uncertainty: question.uncertainty,
      priority: question.priority,
      stopCondition: question.stopCondition,
      escalationCondition: question.escalationCondition,
      budget: question.budget,
    })),
    evidenceRefs: [{ kind: 'project-context', ref: String(context.factsHash) }],
    investigationDecomposition: { schemaVersion: 1, questions: [question] },
    budgetStrategy: {
      schemaVersion: 1,
      providerRequests: 100,
      detailRequests: 140,
      tokens: 1_000_000,
      timeMs: 300_000,
      costMicrousd: 0,
    },
    synthesisPrerequisiteCellIds: Object.fromEntries(
      modules.map((module) => {
        const moduleId = String(module.moduleId);
        return [
          `${moduleId}::cross-dimension-synthesis`,
          [`${moduleId}::coding-standards`, `${moduleId}::design-patterns`],
        ];
      })
    ),
  };
}

function authoredProjection(moduleId: string, dimensionId: string, evidenceEntryId: string) {
  const exclusion = 'Do not bypass the strict result boundary.';
  const markdown = [
    `The ${dimensionId} path preserves the typed Result boundary across the owned module.`,
    'Use the returned discriminant before reading success data so failure information remains explicit and testable.',
    'Keep the same contract at adapters, retries, and persistence boundaries; do not translate a failure into an empty success.',
    '',
    '```ts',
    'export function unwrapStrictResult<T>(result: { ok: true; value: T } | { ok: false; error: Error }): T {',
    '  if (!result.ok) {',
    '    throw result.error;',
    '  }',
    '  return result.value;',
    '}',
    '```',
  ].join('\n');
  return {
    title: `Strict ${dimensionId} result boundary`,
    kind: 'rule',
    doClause: 'Preserve the typed Result boundary and frozen evidence lineage.',
    dontClause: exclusion,
    markdown,
    usageGuide: `Apply this rule to ${dimensionId} changes in the owned module.`,
    retrievalProfile: {
      intents: [`strict ${dimensionId} result boundary`],
      exclusions: [{ text: exclusion }],
    },
    negativeIntent: [exclusion],
    scope: { moduleIds: [moduleId], dimensionIds: [dimensionId] },
    evidenceEntryIds: [evidenceEntryId],
  };
}

function agentResult(reply: string, profileId: string, runId = `fixture-${profileId}`) {
  return {
    runId,
    profileId,
    reply,
    status: 'success' as const,
    toolCalls: [],
    usage: { inputTokens: 1, outputTokens: 1, iterations: 1, durationMs: 1 },
    diagnostics: null,
  };
}

function strictConfig() {
  const strictColdStart = {
    candidateAttemptCap: 100,
    maxAuthoredCandidatesPerCellPass: 1,
    providerRequestCap: 200,
    detailRequestCap: 200,
    tokenCap: 2_000_000,
    timeMsCap: 600_000,
    costMicrousdCap: 5_000_000,
    factQueryObligationCap: 10_000,
    moduleWireBound: 5_000,
    cellWireBound: 100_000,
  };
  return {
    sourceArtifactHash: sha('strict-config'),
    strictColdStart,
    fieldSources: Object.fromEntries(
      Object.keys(strictColdStart).map((field) => [field, `fixture:${field}`])
    ),
  };
}

function factFamilies() {
  return createMainStrictFactQueryFamiliesV1();
}

function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function firstSemanticRecord(semanticReview: Record<string, unknown>): Record<string, unknown> {
  const record = (semanticReview.records as Array<Record<string, unknown>>)[0];
  if (!record) {
    throw new Error('fixture semantic record missing');
  }
  return record;
}

function rehashSemanticReviewCheckpoint(semanticReview: Record<string, unknown>): void {
  for (const record of semanticReview.records as Array<Record<string, unknown>>) {
    record.recordHash = hashCanonicalJson(withoutKey(record, 'recordHash'));
  }
  semanticReview.manifestHash = hashCanonicalJson(withoutKey(semanticReview, 'manifestHash'));
}

function sha(value: string): `sha256:${string}` {
  return `sha256:${Buffer.from(value).toString('hex').padEnd(64, '0').slice(0, 64)}`;
}

function byteSha(value: string): `sha256:${string}` {
  return `sha256:${createHash('sha256').update(value).digest('hex')}`;
}
