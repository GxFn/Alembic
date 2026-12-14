/**
 * 集成测试：Zod Schemas — HTTP/Config 运行时校验
 *
 * 覆盖范围:
 *   - common.ts 基础 schema（PaginationSchema, ContentSchema, ReasoningSchema 等）
 *   - http-requests.ts HTTP 路由 schema（CRUD + 批量 + 搜索）
 *   - config.ts 配置文件 schema（AppConfigSchema）
 */

// ── common schemas ──────────────────────────────────
// ── config schemas ──────────────────────────────────
import {
  AppConfigSchema,
  ComplexityEnum,
  ContentSchema,
  IdField,
  KindEnum,
  KnowledgeTypeEnum,
  LanguageField,
  PaginationSchema,
  ReasoningSchema,
  ScopeEnum,
  StrictKindEnum,
  TitleField,
} from '@alembic/core/shared';
// ── HTTP request schemas ────────────────────────────
import {
  BatchPublishBody,
  CreateGuardRuleBody,
  ResidentSearchBody,
  SearchQuery,
  UpdateKnowledgeBody,
} from '../../lib/shared/schemas/http-requests.js';

describe('Shared schema contracts', () => {
  test('applies pagination defaults, accepts explicit values and enforces limits', () => {
    expect(PaginationSchema.parse({})).toMatchObject({ limit: 20, offset: 0 });
    expect(PaginationSchema.parse({ limit: 50, offset: 100 })).toMatchObject({
      limit: 50,
      offset: 100,
    });
    for (const input of [{ limit: 0 }, { limit: 201 }, { offset: -1 }]) {
      expect.soft(PaginationSchema.safeParse(input).success, JSON.stringify(input)).toBe(false);
    }
  });
  test('permits all only for the non-strict kind filter', () => {
    for (const kind of ['rule', 'pattern', 'fact']) {
      expect(KindEnum.parse(kind)).toBe(kind);
      expect(StrictKindEnum.parse(kind)).toBe(kind);
    }
    expect(KindEnum.parse('all')).toBe('all');
    expect(StrictKindEnum.safeParse('all').success).toBe(false);
    expect(KindEnum.safeParse('invalid').success).toBe(false);
  });
  test('KnowledgeTypeEnum should accept all knowledge types', () => {
    const validTypes = [
      'code-pattern',
      'architecture',
      'best-practice',
      'code-standard',
      'code-style',
      'code-relation',
      'data-flow',
      'event-and-data-flow',
      'module-dependency',
      'boundary-constraint',
      'solution',
      'anti-pattern',
    ];
    for (const t of validTypes) {
      expect(KnowledgeTypeEnum.parse(t)).toBe(t);
    }
  });

  test('recognizes the public complexity and scope vocabulary', () => {
    for (const level of ['beginner', 'intermediate', 'advanced']) {
      expect(ComplexityEnum.parse(level)).toBe(level);
    }
    for (const scope of ['universal', 'project-specific']) {
      expect(ScopeEnum.parse(scope)).toBe(scope);
    }
  });
  test('every identifier, title and language must be non-empty', () => {
    for (const [field, schema] of Object.entries({
      id: IdField,
      title: TitleField,
      language: LanguageField,
    })) {
      expect.soft(schema.safeParse('').success, field).toBe(false);
    }
    expect(IdField.parse('abc')).toBe('abc');
  });
  test('content requires both a body and a rationale', () => {
    for (const body of [{ pattern: 'some pattern' }, { markdown: '# Title' }]) {
      expect(ContentSchema.parse({ ...body, rationale: 'because' })).toMatchObject(body);
    }
    expect(() => ContentSchema.parse({ rationale: 'because' })).toThrow();
    expect(() => ContentSchema.parse({ pattern: 'some' })).toThrow();
  });
  test('reasoning requires sources and bounded confidence', () => {
    const valid = { whyStandard: 'Industry best practice', sources: ['doc.md'], confidence: 0.9 };
    expect(ReasoningSchema.parse(valid)).toMatchObject(valid);
    expect(() => ReasoningSchema.parse({ ...valid, sources: [] })).toThrow();
    expect(() => ReasoningSchema.parse({ ...valid, confidence: 1.5 })).toThrow();
  });
});

describe('HTTP request contracts', () => {
  test('accepts non-empty updates and preserves retrieval profile extensions', () => {
    const retrievalProfile = { schemaVersion: '1', futureProfileField: { review: 'keep' } };
    expect(UpdateKnowledgeBody.parse({ title: 'New Title' }).title).toBe('New Title');
    expect(UpdateKnowledgeBody.parse({ retrievalProfile })).toEqual({ retrievalProfile });
    expect(() => UpdateKnowledgeBody.parse({})).toThrow();
  });
  test('batch publishing accepts 1–100 non-empty IDs', () => {
    const ids = Array.from({ length: 100 }, (_, i) => String(i));
    expect(BatchPublishBody.parse({ ids: ['a'] })).toMatchObject({ ids: ['a'] });
    expect(BatchPublishBody.parse({ ids }).ids).toEqual(ids);
    for (const bad of [[], [''], [...ids, 'overflow']]) {
      expect
        .soft(BatchPublishBody.safeParse({ ids: bad }).success, JSON.stringify(bad))
        .toBe(false);
    }
  });
  test('guard rules require an identity and pattern and default to warning', () => {
    const rule = CreateGuardRuleBody.parse({ name: 'no-eval', pattern: 'eval\\(' });
    expect(rule).toMatchObject({ name: 'no-eval', severity: 'warning' });
    expect(() => CreateGuardRuleBody.parse({ pattern: 'x' })).toThrow();
    expect(() => CreateGuardRuleBody.parse({ name: 'test' })).toThrow();
  });
  test('GET search requires a query and defaults to keyword over all types', () => {
    expect(() => SearchQuery.parse({ q: '' })).toThrow();
    expect(SearchQuery.parse({ q: 'auth' })).toMatchObject({ type: 'all', mode: 'keyword' });
  });
  test('should accept explicit metadata filter fields', () => {
    const result = ResidentSearchBody.parse({
      dimensionId: 'dim-1',
      filters: { scope: 'project-specific' },
      knowledgeType: 'code-pattern',
      mode: 'semantic',
      query: 'auth',
      tags: ['search', 'telemetry'],
    });

    expect(result.dimensionId).toBe('dim-1');
    expect(result.filters).toEqual({ scope: 'project-specific' });
    expect(result.knowledgeType).toBe('code-pattern');
    expect(result.mode).toBe('semantic');
    expect(result.tags).toEqual(['search', 'telemetry']);
  });

  test('GET and POST reject the same retired modes', () => {
    for (const mode of ['bm25', 'context']) {
      expect.soft(SearchQuery.safeParse({ q: 'auth', mode }).success, `${mode} GET`).toBe(false);
      expect
        .soft(ResidentSearchBody.safeParse({ query: 'auth', mode }).success, `${mode} POST`)
        .toBe(false);
    }
  });
});

describe('Configuration', () => {
  test('accepts defaults, typed overrides and unknown extension fields', () => {
    expect(AppConfigSchema.parse({})).toBeDefined();
    const config = {
      database: { type: 'sqlite', path: './test.db' },
      server: { port: 8080, host: '0.0.0.0' },
      logging: { level: 'debug', console: true },
      customField: 'value',
    };
    expect(AppConfigSchema.parse(config)).toMatchObject(config);
  });
  test('rejects out-of-range ports and invalid log levels', () => {
    expect(() => AppConfigSchema.parse({ server: { port: 99999 } })).toThrow();
    expect(() => AppConfigSchema.parse({ logging: { level: 'verbose' } })).toThrow();
  });
});
