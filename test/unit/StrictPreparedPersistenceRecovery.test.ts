import { computeRecipeSourceContentHash } from '@alembic/core';
import {
  type CreateRecipeItem,
  createRecipeCandidateFingerprintProjectionV1,
  createStrictAcceptedCorpusInspectionV1,
  createStrictAdmissionReceiptV1,
  createStrictG1ReceiptV1,
  createStrictG2ReceiptV1,
  createStrictRecipePersistedPayloadV1,
  prepareRecipePersistenceV1,
  RecipeProductionGateway,
  STRICT_G1_HARD_AXES_V1,
  STRICT_G2_HARD_AXES_V1,
} from '@alembic/core/knowledge';
import {
  createStrictModelIndependenceV1,
  createStrictModelInvocationV1,
  STRICT_G2_INDEPENDENT_RULE_V3,
  strictG2ActorFromInvocationV1,
} from '@alembic/core/production';
import { describe, expect, it, vi } from 'vitest';

describe('strict prepared-id crash recovery', () => {
  it('recovers the exact prepared row after a post-create crash without allocating or creating again', async () => {
    const source = {
      title: 'Prepared persistence survives restart',
      description: 'Inspect the deterministic row before creating.',
      trigger: '@prepared-recovery',
      whenClause: 'After a crash between durable create and readback',
      kind: 'pattern',
      category: 'reliability',
      doClause: 'Inspect the deterministic row before creating.',
      dontClause: 'Do not allocate a replacement identifier.',
      coreCode: 'persistPreparedReviewedCandidate(item, prepared, context)',
      content: {
        markdown: 'Use the journal-bound prepared identifier for recovery.',
        pattern: '',
      },
      usageGuide: 'Apply after a crash between durable create and readback.',
      scope: 'main',
      moduleName: 'main',
      dimensionId: 'reliability',
      sourceRefs: ['E-prepared'],
    };
    const item = {
      ...source,
      retrievalProfile: {
        schemaVersion: '1',
        primaryLanguage: 'en',
        summary: { primary: source.title, technicalEnglish: source.title },
        concepts: [
          {
            term: 'prepared identifier',
            language: 'en',
            provenanceRefs: ['field:content.markdown'],
          },
        ],
        scenarios: [
          { text: 'recover prepared recipe', language: 'en', provenanceRefs: ['field:whenClause'] },
        ],
        exclusions: [
          {
            text: 'random replacement',
            language: 'en',
            provenanceRefs: ['field:dontClause'],
          },
        ],
        provenance: {
          evidenceRefs: source.sourceRefs,
          sourceFieldRefs: ['field:content.markdown', 'field:whenClause', 'field:dontClause'],
          sourceContentHash: computeRecipeSourceContentHash(source),
          generator: 'prepared-test',
        },
      },
    } satisfies CreateRecipeItem;
    const reviewed = createRecipeCandidateFingerprintProjectionV1({
      title: item.title ?? '',
      kind: item.kind ?? '',
      category: item.category ?? '',
      trigger: item.trigger ?? '',
      whenClause: item.whenClause ?? '',
      doText: item.doClause ?? '',
      dontText: item.dontClause ?? '',
      coreCode: item.coreCode ?? '',
      pattern: item.content?.pattern ?? '',
      markdown: item.content?.markdown ?? '',
      usageGuide: item.usageGuide ?? '',
      retrievalProfile: item.retrievalProfile,
      // 审阅投影与实际准备写入的排除项必须共用相同文本，否则指纹检查会先于崩溃点终止。
      negativeIntents: item.retrievalProfile.exclusions.map(({ text }) => text),
      scopeId: item.scope ?? '',
      moduleId: item.moduleName ?? '',
      dimensionId: item.dimensionId ?? '',
      evidenceRefs: item.sourceRefs ?? [],
      lineageHashes: ['sha256:lineage'],
      persistedPayload: createStrictRecipePersistedPayloadV1(item, 'alembic-agent'),
    });
    const g1Receipt = createStrictG1ReceiptV1({
      candidateFingerprint: reviewed.authoredFingerprint,
      retrievalReadinessHash: 'sha256:retrieval-ready',
      rows: STRICT_G1_HARD_AXES_V1.map((axis) => ({
        axis,
        verdict: 'pass' as const,
        reasonCode: 'verified',
        evidenceRefs: [`E-prepared:${axis}`],
      })),
    });
    const acceptedCorpus = createStrictAcceptedCorpusInspectionV1({
      runId: 'run-prepared-crash',
      analysisFixpointHash: 'sha256:fixpoint',
      privateCorpusRevision: 'revision-prepared',
      revisionRootManifestHash: `sha256:${'9'.repeat(64)}`,
      entries: [],
    });
    const admissionReceipt = createStrictAdmissionReceiptV1({
      g1Receipt,
      corpusInspection: acceptedCorpus,
      inputFingerprint: reviewed.authoredFingerprint,
      finalAdmittedFingerprint: reviewed.authoredFingerprint,
      exactMatches: [],
      semanticMatches: [],
      consolidation: {
        action: 'create',
        reasonCode: 'strict-test-novel-candidate',
        targetRecipeId: null,
        targetFingerprint: null,
      },
      algorithmVersion: 'gateway-admission-v1',
    });
    const call = (role: 'producer' | 'reviewer') =>
      createStrictModelInvocationV1({
        role,
        runId: admissionReceipt.runId,
        invocationId: `fixture-${role}`,
        servedModelId: `${role}-v1`,
        route: {
          providerId: 'fixture',
          modelId: role,
          canonicalModelId: role,
          modelVersion: `${role}-v1`,
          artifactHash: `sha256:${(role === 'producer' ? 'a' : 'b').repeat(64)}`,
          deploymentHash: `sha256:${'c'.repeat(64)}`,
        },
        promptHash: `sha256:${'d'.repeat(64)}`,
        outputHash: `sha256:${'e'.repeat(64)}`,
      });
    const producer = call('producer'),
      reviewer = call('reviewer');
    const g2Receipt = createStrictG2ReceiptV1({
      g1Receipt,
      admissionReceipt,
      reviewedFingerprint: reviewed.authoredFingerprint,
      producer: strictG2ActorFromInvocationV1(producer, 'fixture'),
      reviewer: strictG2ActorFromInvocationV1(reviewer, 'fixture'),
      independentReview: {
        schemaVersion: 1,
        decisionHash: 'a'.repeat(64),
        duplicateDecision: 'no-match',
        verdict: 'pass',
        modelEvidence: createStrictModelIndependenceV1({
          producer,
          reviewer,
          admissionId: admissionReceipt.admissionId,
        }),
      },
      rows: STRICT_G2_HARD_AXES_V1.map((axis) => ({
        axis,
        axisVerdict: 'pass' as const,
        score: 2 as const,
        reasonCode: 'verified',
        evidenceRefs: [`E-prepared:${axis}`],
        repairable: false,
      })),
      novelty: {
        decision: 'novel-project-specific',
        reasonCode: 'project-specific-mechanism',
        evidenceRefs: ['E-prepared'],
      },
      duplicate: {
        decision: 'no-match',
        reasonCode: 'complete-corpus-no-match',
        evidenceRefs: ['E-prepared'],
        admissionAlgorithmVersion: admissionReceipt.algorithmVersion,
        comparedPrivateCorpusRevision: admissionReceipt.privateCorpusRevision,
        matchedRecipeIds: [],
        matchedFingerprints: [],
        targetRecipeId: null,
        consolidationFingerprint: null,
      },
      repairAttempt: 0,
      calibrationReceiptHash: 'sha256:calibration',
      ruleVersion: STRICT_G2_INDEPENDENT_RULE_V3,
      permittedRepairFields: [],
    });
    const prepared = prepareRecipePersistenceV1({
      runId: 'run-prepared-crash',
      analysisFixpointHash: 'sha256:fixpoint',
      privateCorpusRevision: 'revision-prepared',
      admissionId: admissionReceipt.admissionId,
      cellId: 'main::reliability',
      authoredFingerprint: reviewed.authoredFingerprint,
      causalParentIds: ['hypothesis-1'],
      expectedDbHash: 'sha256:db-row',
      expectedFileHash: 'sha256:file-row',
      journalStepHash: 'sha256:journal-step',
    });
    let stored: {
      id: string;
      title: string;
      lifecycle: string;
      privateCorpusRevision: string;
      preparedHash: string;
      admissionId: string;
      g1ReceiptHash: string;
      admissionReceiptHash: string;
      g2ReceiptHash: string;
      authoredFingerprint: string;
      dbHash: string;
      fileHash: string;
    } | null = null;
    let crashAfterCreate = true;
    const create = vi.fn(async (data: Record<string, unknown>) => {
      stored = {
        id: String(data.id),
        title: String(data.title),
        lifecycle: 'pending',
        privateCorpusRevision: prepared.privateCorpusRevision,
        preparedHash: prepared.preparedHash,
        admissionId: admissionReceipt.admissionId,
        g1ReceiptHash: g1Receipt.receiptHash,
        admissionReceiptHash: admissionReceipt.receiptHash,
        g2ReceiptHash: g2Receipt.receiptHash,
        authoredFingerprint: reviewed.authoredFingerprint,
        dbHash: prepared.expectedDbHash,
        fileHash: prepared.expectedFileHash,
      };
      return stored;
    });
    const gateway = new RecipeProductionGateway({
      projectRoot: '/strict-fixture',
      knowledgeService: {
        create,
        async update() {
          throw new Error('unexpected-update');
        },
        async updateQuality() {
          throw new Error('unexpected-quality-update');
        },
      },
      authorizePreparedRecipe: (journalToken, candidate) =>
        journalToken === prepared.journalStepHash &&
        candidate.preparedHash === prepared.preparedHash,
      async inspectPreparedRecipe() {
        if (!stored) {
          return null;
        }
        if (crashAfterCreate) {
          crashAfterCreate = false;
          throw new Error('SIMULATED_POST_CREATE_CRASH');
        }
        return stored;
      },
    });
    const context = {
      source: 'alembic-agent' as const,
      userId: 'strict-production',
      journalToken: prepared.journalStepHash,
      reviewedProjection: reviewed,
      g1Receipt,
      admissionReceipt,
      g2Receipt,
    };

    await expect(gateway.persistPreparedReviewedCandidate(item, prepared, context)).rejects.toThrow(
      'SIMULATED_POST_CREATE_CRASH'
    );
    const recovered = await gateway.persistPreparedReviewedCandidate(item, prepared, context);

    expect(recovered).toMatchObject({
      status: 'recovered',
      recipe: { id: prepared.preparedRecipeId },
      strictUuidAllocations: 0,
    });
    expect(create).toHaveBeenCalledTimes(1);
  });
});
