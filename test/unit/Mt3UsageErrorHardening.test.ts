/**
 * Train B MT3 — usage-error hardening regression negatives (RIC-3 trim).
 *
 * The resident MCP-mirror handlers and their shadow schemas were deleted after
 * MCP capability moved to AlembicPlugin. The surviving Alembic-owned negative is
 * bootstrap refine published-recipe cap honesty (relocated to service/bootstrap).
 */

import { describe, expect, it, vi } from 'vitest';
import {
  formatPublishedTitles,
  generateRefine,
  PUBLISHED_TITLES_PROMPT_CAP,
} from '../../lib/recipe-pipeline/generate/runtime/GenerateRefine.js';

describe('MT3 usage-error hardening', () => {
  // 固定本地服务合同，不调用模型、知识库或真实 HTTP 写入。
  function refinementFixture() {
    const candidate = { id: 'candidate', title: 'Candidate', description: 'original' };
    const get = vi.fn(async () => ({ toJSON: () => candidate }));
    const list = vi.fn(async ({ lifecycle }: { lifecycle: string }) => ({
      data: lifecycle === 'pending' ? [{ toJSON: () => candidate }] : [{ title: 'Active recipe' }],
    }));
    const update = vi.fn(async (): Promise<typeof candidate | null> => candidate);
    const aiProvider = {
      name: 'fixture',
      chatWithStructuredOutput: vi.fn(async () => ({ description: 'revised' })),
    };
    const services: Record<string, unknown> = {
      aiProvider,
      knowledgeService: { get, list, update },
      generateTaskManager: { emitProgress: vi.fn() },
    };
    const container = {
      singletons: { aiProvider, _aiProviderManager: { isReady: true } },
      get<T>(name: string) {
        return services[name] as T;
      },
    };
    return { ctx: { container }, get, list, update, aiProvider };
  }
  it('previews the pending page with published titles without updating knowledge', async () => {
    const { ctx, get, list, update, aiProvider } = refinementFixture();
    const result = await generateRefine(ctx, { dryRun: true });
    expect(list).toHaveBeenCalledWith(
      { lifecycle: 'pending', source: 'bootstrap' },
      { page: 1, pageSize: 200 }
    );
    expect(get).not.toHaveBeenCalled();
    expect(aiProvider.chatWithStructuredOutput).toHaveBeenCalledWith(
      expect.stringContaining('Active recipe'),
      expect.any(Object)
    );
    expect(result.data).toMatchObject({
      total: 1,
      refined: 0,
      results: [{ id: 'candidate', preview: { description: 'revised' } }],
    });
    expect(update).not.toHaveBeenCalled();
  });
  it('attributes explicit updates and counts only acknowledged changes', async () => {
    const { ctx, get, update } = refinementFixture();
    const actor = { userId: 'actor-a' };
    const result = await generateRefine(ctx, { candidateIds: ['candidate'], actor });
    expect(get).toHaveBeenCalledWith('candidate');
    expect(update).toHaveBeenCalledWith(
      'candidate',
      expect.objectContaining({ description: 'revised' }),
      actor
    );
    expect(result.data).toMatchObject({ total: 1, refined: 1, errors: [] });
    update.mockResolvedValueOnce(null);
    const lost = await generateRefine(ctx, { candidateIds: ['candidate'], actor });
    expect(lost.data).toMatchObject({
      total: 1,
      refined: 0,
      errors: [{ id: 'candidate', error: expect.stringContaining('receipt') }],
    });
    expect(update).toHaveBeenCalledTimes(2);
  });
  describe('bootstrap refine prompt cap honesty', () => {
    it('declares truncation when more than the cap of published recipes exist', () => {
      const titles = Array.from({ length: 25 }, (_, i) => `Recipe-${i + 1}`);
      const rendered = formatPublishedTitles(titles);
      expect(rendered).toContain(`前 ${PUBLISHED_TITLES_PROMPT_CAP} 个`);
      expect(rendered).toContain('共 25 个');
      expect(rendered).toContain('Recipe-20');
      expect(rendered).not.toContain('Recipe-21');
    });

    it('renders the full list without truncation wording when under the cap', () => {
      const rendered = formatPublishedTitles(['A', 'B']);
      expect(rendered).toBe('已发布的 Recipe: A, B');
    });
  });
});
