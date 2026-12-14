import { computeRecipeSourceContentHash } from '@alembic/core';

/** 创建 wire format 测试数据 */
export function makeWireData(
  overrides: Record<string, unknown> & { kind?: string; knowledgeType?: string } = {}
) {
  const data = {
    title: 'URLSession 网络请求指南',
    description: '使用 URLSession 进行 HTTP 请求的最佳实践',
    trigger: 'urlsession',
    language: 'swift',
    category: 'networking',
    knowledgeType: 'best-practice',
    kind:
      overrides.kind ?? (overrides.knowledgeType === 'boundary-constraint' ? 'rule' : 'pattern'),
    whenClause: '当 Swift 客户端需要发送 HTTP 请求时',
    doClause: '使用 URLSession.shared.dataTask 创建并管理请求任务',
    dontClause: '不要把底层传输错误直接暴露给功能界面',
    content: {
      pattern: 'let task = URLSession.shared.dataTask(with: url) { data, response, error in }',
      rationale: '使用 Foundation 原生网络 API，无需第三方库依赖',
    },
    reasoning: {
      whyStandard: '测试源码中的调用模式提供了可核对的实现证据',
      sources: ['test/fixtures/knowledge.ts:5-32'],
      confidence: 0.95,
    },
    tags: ['networking', 'swift', 'ios'],
    ...overrides,
  };
  return {
    ...data,
    retrievalProfile: {
      schemaVersion: '1',
      primaryLanguage: 'zh-CN',
      summary: {
        primary: String(data.description),
        technicalEnglish:
          'Use URLSession.shared.dataTask to create and manage an HTTP request task.',
      },
      concepts: [
        {
          term: 'URLSession.shared.dataTask',
          language: 'en',
          provenanceRefs: ['field:content.pattern'],
        },
      ],
      scenarios: [
        {
          text: String(data.whenClause),
          language: 'zh-CN',
          provenanceRefs: ['field:whenClause'],
        },
      ],
      exclusions: [
        {
          text: String(data.dontClause),
          language: 'zh-CN',
          provenanceRefs: ['field:dontClause'],
        },
      ],
      provenance: {
        evidenceRefs: ['test/fixtures/knowledge.ts:5-32'],
        sourceFieldRefs: [
          'field:title',
          'field:description',
          'field:whenClause',
          'field:doClause',
          'field:dontClause',
          'field:content.pattern',
          'field:content.rationale',
        ],
        sourceContentHash: computeRecipeSourceContentHash(data),
        generator: 'knowledge-fixture',
      },
    },
  };
}
