// 每一步只声明相对上一步新出现或改变的字段。双轨、判据及结局均从同一串事件投影。
// edge 复用图谱编号。sources 的 @n 表示原边第 n 段（从 0 开始），其余引用按真实文件基名和行号解析。
export function step(
  edge,
  title,
  caller,
  worker,
  rule,
  changes,
  sources,
  test,
  limit,
  contract,
  options = {},
) {
  return {
    edge: 'E-' + edge,
    title,
    caller,
    worker,
    rule,
    changes,
    sources,
    test,
    limit,
    contract,
    ...options,
  };
}
export const scenario = (id, title, peer, entry, inputs, steps, verdict, focus) => ({
  id,
  title,
  peer,
  entry,
  inputs,
  steps,
  verdict,
  focus,
});
export const CLI = 'A-59b655bae6b8',
  HTTP = 'A-b14c904f2941',
  STATUS = 'A-36e9fbdb7e2f',
  CANCEL = 'A-f2e37d0e066d';
export const RESCAN = 'A-b86991b3fa5b',
  BATCH = 'A-309cbd10765e',
  QUERY = 'A-6a37b1ccbcde';
export const FULL = 'GenerateWorkflow:11-21',
  TASK = 'GenerateTaskManager:58-76',
  JOB = 'jobs:135-160';
