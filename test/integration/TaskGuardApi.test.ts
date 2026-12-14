/**
 * 集成测试：Guard HTTP API
 *
 * 覆盖范围：
 *   ✓ POST /api/v1/guard/file — Guard 文件检查
 *   ✓ 错误处理
 */

import assert from 'node:assert/strict';
import { z } from 'zod';
import AppRuntime from '../../lib/Bootstrap.js';
import { HttpServer } from '../../lib/http/HttpServer.js';
import { getServiceContainer } from '../../lib/injection/ServiceContainer.js';
import { getTestPort } from '../fixtures/factory.js';

const PORT = getTestPort();
const BASE = `http://localhost:${PORT}/api/v1`;

async function post(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return z
    .discriminatedUnion('success', [
      z.object({ success: z.literal(true), data: z.object({ violations: z.array(z.unknown()) }) }),
      z.object({ success: z.literal(false) }),
    ])
    .parse(await res.json());
}

describe('Integration: Guard HTTP API', () => {
  let appRuntime: AppRuntime;
  let httpServer: HttpServer;

  beforeAll(async () => {
    appRuntime = new AppRuntime({ env: 'test' });
    const components = await appRuntime.initialize();

    const container = getServiceContainer();
    await container.initialize(components);

    httpServer = new HttpServer({
      port: PORT,
      host: 'localhost',
      enableRedis: false,
      cacheMode: 'memory',
    });
    await httpServer.initialize();
    await httpServer.start();
  }, 30_000);

  afterAll(async () => {
    if (httpServer) {
      await httpServer.stop();
    }
    if (appRuntime) {
      await appRuntime.shutdown();
    }
  });

  // ── Guard 文件检查 ──────────────────────────

  describe('POST /guard/file', () => {
    it('should check a JavaScript file', async () => {
      const res = await post('/guard/file', {
        filePath: '/tmp/test.js',
        content: 'const x = 1;\nconsole.log(x);',
        language: 'javascript',
      });
      expect(res.success).toBe(true);
      assert(res.success);
      expect(res.data).toHaveProperty('violations');
      expect(Array.isArray(res.data.violations)).toBe(true);
    });

    it('should reject missing filePath', async () => {
      const res = await post('/guard/file', {
        content: 'const x = 1;',
      });
      expect(res.success).toBe(false);
    });
  });
});
