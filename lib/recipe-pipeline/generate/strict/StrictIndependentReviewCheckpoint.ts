import {
  type IndependentReviewDecisionV1,
  IndependentValueReviewer,
} from '@alembic/agent/evaluation';
import type { StrictProducerExpressionSetV1 } from '@alembic/agent/production';
import {
  assertStrictG2ReceiptV1,
  createStrictExpressionTerminalReturnReceiptV1,
  createTypedGateReturnV1,
  STRICT_G2_INDEPENDENT_RULE_V2,
  STRICT_G2_INDEPENDENT_RULE_V3,
  type StrictExpressionTerminalReturnReceiptV1,
  type StrictG2ReceiptV1,
} from '@alembic/core/production';
import { hashCanonicalJson } from '@alembic/core/project-context-foundation';
import type { StrictPrivateCorpusContentResultV1 } from './StrictPrivateCorpusRuntime.js';

/** 收窄只能由同一条证据链、同一作用域下实际改写的子版本接替。 */
export function hasStrictReviewSuccessor(
  sets: readonly StrictProducerExpressionSetV1[],
  parent: StrictProducerExpressionSetV1,
  proposal: StrictProducerExpressionSetV1['proposals'][number]
): boolean {
  const children = sets.filter((child) => child.parentSetId === parent.setId);
  const child = children[0];
  return (
    children.length === 1 &&
    child.version === parent.version + 1 &&
    child.hypothesis.hypothesisId === parent.hypothesis.hypothesisId &&
    child.lineage.lineageHash === parent.lineage.lineageHash &&
    child.repairNode.parentNodeIds.length === 1 &&
    child.repairNode.parentNodeIds[0] === parent.repairNode.nodeId &&
    child.proposals.some(
      (next) =>
        next.expressionId !== proposal.expressionId &&
        next.authoredFingerprint !== proposal.authoredFingerprint &&
        hashCanonicalJson(next.authored.scope) === hashCanonicalJson(proposal.authored.scope)
    )
  );
}

/**
 * 只记录结构化裁决和凭证。评审完成时立即封存，即使整个表达式集合未能闭合，
 * 重启也不能靠重抽一次模型结果把已拒绝的候选变成通过。
 */
export interface StrictIndependentReviewRecord {
  readonly expressionId: string;
  readonly requestHash: string;
  readonly repairAttempt: number;
  readonly decision: IndependentReviewDecisionV1;
  readonly result:
    | { readonly kind: 'failed'; readonly gate: StrictExpressionTerminalReturnReceiptV1 }
    | {
        readonly kind: 'pass' | 'g2-rejected' | 'revision-required' | 'repair-superseded';
        readonly g2: StrictG2ReceiptV1;
      };
}

export interface StrictIndependentReviewCheckpoint {
  readonly schemaVersion: 1;
  readonly records: readonly StrictIndependentReviewRecord[];
  readonly manifestHash: string;
}

export interface StrictIndependentReviewPort {
  lookup(expressionId: string): StrictIndependentReviewRecord | undefined;
  confirm(record: StrictIndependentReviewRecord): Promise<void>;
  manifestHash(): string;
}

export function sealIndependentReviews(
  records: readonly StrictIndependentReviewRecord[]
): StrictIndependentReviewCheckpoint {
  const semantic = { schemaVersion: 1 as const, records };
  return { ...semantic, manifestHash: hashCanonicalJson(semantic) };
}

/** 首次签发和重放都要求回执、评审与终态相符。空轴拒绝仅能消费失败凭证。 */
function assertReviewRecord(record: StrictIndependentReviewRecord, historical = false): void {
  const { decision, result, repairAttempt } = record;
  if (historical) {
    IndependentValueReviewer.assertHistoricalDecision(decision, repairAttempt);
  }
  const projection = historical
    ? null
    : IndependentValueReviewer.projectG2Review(decision, repairAttempt);
  if (result.kind === 'failed') {
    const { gateReturn, ...fields } = result.gate;
    const { schemaVersion: _schema, returnHash: _hash, ...gateInput } = gateReturn;
    const rebuilt = createStrictExpressionTerminalReturnReceiptV1({
      ...fields,
      gateReturn: createTypedGateReturnV1(gateInput),
    });
    if (
      (projection ? projection.kind !== 'unscored' : decision.axes.length !== 0) ||
      result.gate.expressionId !== record.expressionId ||
      gateReturn.gate !== 'G2' ||
      gateReturn.verdict !== 'failed' ||
      gateReturn.reasonCode !== decision.reasonCode ||
      hashCanonicalJson(rebuilt) !== hashCanonicalJson(result.gate)
    ) {
      throw new Error('STRICT_INDEPENDENT_REVIEW_FAILURE_DIVERGENCE');
    }
    return;
  }
  const { g2 } = result;
  assertStrictG2ReceiptV1(g2);
  if (
    (projection
      ? projection.kind !== 'scored' ||
        g2.ruleVersion !== STRICT_G2_INDEPENDENT_RULE_V3 ||
        hashCanonicalJson(g2.independentReview) !==
          hashCanonicalJson(projection.fields.independentReview)
      : decision.axes.length === 0 ||
        g2.ruleVersion !== STRICT_G2_INDEPENDENT_RULE_V2 ||
        decision.decisionHash !== g2.independentReview?.decisionHash ||
        decision.duplicateDecision !== g2.independentReview.duplicateDecision ||
        (decision.verdict === 'narrow' ? 'revise' : decision.verdict) !== g2.verdict) ||
    g2.repairAttempt !== repairAttempt ||
    (g2.verdict === 'pass' && result.kind !== 'pass') ||
    (g2.verdict === 'reject' && result.kind !== 'g2-rejected') ||
    (g2.verdict === 'revise' &&
      result.kind !== 'revision-required' &&
      result.kind !== 'repair-superseded')
  ) {
    throw new Error('STRICT_INDEPENDENT_REVIEW_VERDICT_DIVERGENCE');
  }
}

export function assertIndependentReviewCheckpoint(
  checkpoint: StrictIndependentReviewCheckpoint,
  content?: StrictPrivateCorpusContentResultV1,
  historical = false
): void {
  if (
    checkpoint.schemaVersion !== 1 ||
    !Array.isArray(checkpoint.records) ||
    checkpoint.manifestHash !== sealIndependentReviews(checkpoint.records).manifestHash ||
    (content && content.independentReviewManifestHash !== checkpoint.manifestHash)
  ) {
    throw new Error('STRICT_INDEPENDENT_REVIEW_MANIFEST_DIVERGENCE');
  }
  const seen = new Set<string>();
  const terminals = new Map(content?.expressionTerminalRows.map((row) => [row.expressionId, row]));
  const members = new Map(content?.readyMembers.map((row) => [row.recipeId, row]));
  if (content && terminals.size !== content.expressionTerminalRows.length) {
    throw new Error('STRICT_INDEPENDENT_REVIEW_TERMINAL_DIVERGENCE');
  }
  for (const record of checkpoint.records) {
    if (seen.has(record.expressionId)) {
      throw new Error('STRICT_INDEPENDENT_REVIEW_REUSED');
    }
    seen.add(record.expressionId);
    assertReviewRecord(record, historical);
    if (!content) {
      continue;
    }
    const terminal = terminals.get(record.expressionId);
    const result = record.result;
    if (!terminal || result.kind === 'revision-required') {
      throw new Error('STRICT_INDEPENDENT_REVIEW_TERMINAL_DIVERGENCE');
    }
    if (result.kind === 'pass') {
      // content-ready 引用持久化 binding，不能将另一条已通过的评审挪到本候选。
      const member = terminal.recipeId && members.get(terminal.recipeId);
      if (
        !member ||
        terminal.terminalFate !== 'content-ready' ||
        member.authoredFingerprint !== result.g2.reviewedFingerprint ||
        member.runId !== result.g2.runId ||
        member.privateCorpusRevision !== result.g2.privateCorpusRevision ||
        member.analysisFixpointHash !== result.g2.analysisFixpointHash ||
        terminal.terminalReceiptId !== member.bindingHash ||
        terminal.terminalReceiptHash !== member.bindingHash
      ) {
        throw new Error('STRICT_INDEPENDENT_REVIEW_TERMINAL_DIVERGENCE');
      }
      continue;
    }
    const receipt = result.kind === 'failed' ? result.gate : result.g2;
    const receiptId =
      result.kind === 'failed' ? result.gate.receiptId : `g2:${receipt.receiptHash.slice(7, 31)}`;
    if (
      terminal.terminalFate !== result.kind ||
      terminal.recipeId !== null ||
      terminal.terminalReceiptId !== receiptId ||
      terminal.terminalReceiptHash !== receipt.receiptHash
    ) {
      throw new Error('STRICT_INDEPENDENT_REVIEW_TERMINAL_DIVERGENCE');
    }
  }
  for (const row of terminals.values()) {
    if (
      ['content-ready', 'g2-rejected', 'repair-superseded', 'failed'].includes(row.terminalFate) &&
      !seen.has(row.expressionId)
    ) {
      throw new Error('STRICT_INDEPENDENT_REVIEW_MISSING');
    }
  }
}

/** 每条表达式只能绑定一次。恢复时逐字段重建再对照，不能重跑模型覆盖现有记录。 */
export function independentReviewPort(
  initial: StrictIndependentReviewCheckpoint,
  save: (checkpoint: StrictIndependentReviewCheckpoint) => Promise<void>
): StrictIndependentReviewPort {
  assertIndependentReviewCheckpoint(initial);
  let current = initial;
  const byId = new Map(current.records.map((row) => [row.expressionId, row]));
  return {
    lookup: (id) => byId.get(id),
    manifestHash: () => current.manifestHash,
    async confirm(record) {
      const previous = byId.get(record.expressionId);
      if (previous) {
        if (hashCanonicalJson(previous) !== hashCanonicalJson(record)) {
          throw new Error('STRICT_INDEPENDENT_REVIEW_REPLAY_DIVERGENCE');
        }
        return;
      }
      assertReviewRecord(record);
      const next = sealIndependentReviews([...current.records, record]);
      await save(next);
      current = next;
      byId.set(record.expressionId, record);
    },
  };
}
