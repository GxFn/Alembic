import { testConfig } from './vitest.config.js';

// 保留本地受限环境的单独入口。标准单元测试仍包含 SandboxNetworkProxy。
export default testConfig('codex');
