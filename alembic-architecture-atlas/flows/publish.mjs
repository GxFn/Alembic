import { BATCH, HTTP, step as s, scenario } from './records.mjs';
const schema = 'http-requests:26-31 http-requests:64',
  receipt = 'knowledge-write-receipt:4-47';
const accept = s(
  '14-07',
  '确认请求',
  '提交两个编号',
  '通过 confirmed 检查',
  'BatchPublishBody 要求 1 到 100 个非空字符串。Schema 允许省略 confirmed，路由另外检查确认。这里设 confirmed=true，进入批处理。',
  { '请求 confirmed': 'true', 待处理: '2 个编号' },
  'knowledge:481-489',
  '~KnowledgeRouteEntrypointSafetyAo3:258,259',
  '成功夹具断言 HTTP 200 与两次调用。这里没有推断所有请求都受理。',
  schema,
);
const run = s(
  '14-07',
  '并发结算',
  '等待整批响应',
  '分别调用 publish',
  '每个编号单独经 ioLimit 处理，Promise.allSettled 等所有项结算。下表按输入顺序标记 A、B，不假设完成先后。缺回执会拒绝对应项。',
  { 'publish 调用': '2', 逐项状态: '等待分别结算' },
  'knowledge:491-508 knowledge-write-receipt:19-47',
  null,
  '没有控制并发时序的断言。调用次数可在本例下一步核实。',
  receipt,
);
function batchCase(n, id, title, peer) {
  const success = n === 2;
  const state = n === 0 ? 'A、B 均缺失' : success ? 'A、B 均返回' : '仅 A 返回';
  const split = s(
    n === 0 ? '14-08' : success ? '14-07' : '14-09',
    '核实回执',
    state,
    '成功 ' + n + ' · 失败 ' + (2 - n),
    '只有非空回执进入 published。缺回执项归入 failed，错误码 KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE 的含义是写入结果未知。' +
      (success ? '本例没有未知项。' : '必须按编号回读，不能盲目重试。'),
    {
      逐项状态: state,
      published: n === 0 ? '[]' : success ? 'A · B' : 'A',
      failed: n === 0 ? 'A · B' : success ? '[]' : 'B',
      successCount: String(n),
      failureCount: String(2 - n),
      writeState: success ? '无未知项' : '缺失项 unknown',
    },
    'knowledge:491-508 knowledge:710-727',
    n === 0
      ? '=KnowledgeWriteReceiptBoundary:163,173'
      : success
        ? '=KnowledgeRouteEntrypointSafetyAo3:259,261'
        : '=KnowledgeWriteReceiptBoundary:110,127,134',
    'A、B 代表夹具中两项。断言检查计数与回执边界，不代表底层存储状态。',
    receipt,
    { caseRef: success ? undefined : 'batch/' + (n === 0 ? 1 : 0) },
  );
  const response = s(
    split.edge.slice(2),
    '读取整批响应',
    '收到 success=true',
    '尝试刷新检索面',
    '结算后仍尝试刷新。路由正常返回时 publication.confirmed 表示控制器确认，lifecycle 是响应里的目标状态。partial 仅在存在未知项时输出，并由是否至少一项成功决定。',
    {
      success: 'true',
      total: '2',
      'publication.confirmed': 'true',
      'publication.lifecycle': 'active',
      unknownCount: success ? '未返回' : String(2 - n),
      partial: success ? '未返回' : String(n > 0),
      requiresReadback: success ? '未返回' : 'true',
      retryable: success ? '未返回' : 'false',
      检索命中: '没有按编号查询的证据',
    },
    'knowledge:509-528 knowledge:720-730',
    n === 0
      ? '=KnowledgeWriteReceiptBoundary:163'
      : success
        ? '=KnowledgeRouteEntrypointSafetyAo3:260,261'
        : '=KnowledgeWriteReceiptBoundary:110,132',
    '确认标记与成功数分开断言。顶层 success 见路由构造。未知数为零时额外字段省略。',
    schema,
    { caseRef: split.caseRef },
  );
  return scenario(
    id,
    title,
    peer,
    BATCH,
    { 请求: 'ids=[A, B] · confirmed=true', 回执: state },
    [accept, run, split, response],
    n === 0
      ? 'confirmed 为真，成功 0 项。两项都要回读，partial 为假。'
      : success
        ? '成功 2 项，响应省略 unknownCount。还没有检索命中证据。'
        : '仅 A 有回执。B 需要回读，成功 1 项，partial 为真。',
  );
}
export const batch = {
  id: 'batch',
  name: '批量发布',
  topics: ['14', '15', 'j3', 'story'],
  kind: '路由测试 · 网关替身',
  question: '控制器已确认，为什么成功数仍为零？',
  premise: '同一类批量请求，两个编号，已确认。固定正常返回的路由，只改变网关能交回几份回执。',
  note: '这里只比较发布请求。两个编号是匿名位置。未收到回执无法判断底层是否写入。刷新结果看 searchFreshness，条目可见性另查对应编号。',
  scenes: [
    batchCase(0, 'zero', '零份回执', 'one'),
    batchCase(1, 'one', '仅一份回执', 'zero'),
    batchCase(2, 'both', '两份齐全', 'one'),
  ],
};
const strictContract = 'StrictProductionJournal:21-39';
const strictStart = s(
  '10-06',
  '进入严格流程',
  '提交严格生产参数',
  '进入专用编排',
  '假设有完整授权，项目身份与计划相符。门面将 strictProduction 交给 full，跳过普通计划选择器。以下从执行函数视角观察，HTTP 首次响应是另一层。',
  { 执行路径: 'strict-production', 普通计划门: '未进入' },
  'RecipePipelineFacade:28-53 ColdStartWorkflow:126-139 StrictColdStartOrchestrator:187-212',
  '=RecipePipelineFacadeStrict:38,39',
  '门面测试检查普通计划未调用和严格参数转交。集成夹具从执行函数进入。',
  'RecipePipelineFacade:28-47',
);
const privateWrite = s(
  '22-02',
  '提交私有候选',
  '尚未拿到完成报告',
  '需要调用 publish',
  '设私有候选已经通过前序校验并落库，且还不是 active。已处于 active 的条目会跳过本次发布，不属于这对样例。',
  { 私有候选: '已提交', 公开路由: '尚未进入切换' },
  'StrictColdStartOrchestrator:277-296 StrictPrivateCorpusRuntime:778-795',
  null,
  '观察通过上游检查的分支。测试未逐项断言所有前置状态。',
  'StrictPrivateCorpusRuntime:778-790',
);
const lost = s(
  '22-03',
  '检查发布回执',
  '执行函数抛错',
  '未进入内容封存',
  '夹具让真实 publish 完成，再将返回值替换为 null。requireKnowledgeWriteReceipt 先抛错，未进入 active 校验与成员证明。私有库按编号却能查到 active。',
  {
    publish: 'null',
    code: 'KNOWLEDGE_WRITE_RECEIPT_UNAVAILABLE',
    writeState: 'unknown',
    requiresReadback: 'true',
    retryable: 'false',
    '私有 lifecycle': 'active · 测试只读回查',
    CONTENT_READY_CORPUS_SEALED: '未写入',
    PUBLIC_CAS_PREPARED: '未写入',
    公开路由: '未进入切换',
    执行结果: '拒绝 · 外部原值未查',
  },
  'StrictPrivateCorpusRuntime:794-805 knowledge-write-receipt:19-47 StrictColdStartOrchestrator:153-179',
  '=StrictRecipePipelineFacade:87,111,112,126',
  '断言同时覆盖抛错、两条日志缺席与私有库回读。外部环境恢复还取决于 setupAuthority、会话与恢复点，本例没有旧路由字节断言。',
  receipt + ' !StrictRecipePipelineFacade:78-85',
  { caseRef: 'cas/1' },
);
const ready = s(
  '22-03',
  '检查发布回执',
  '执行仍在继续',
  'active 校验通过',
  '返回有效条目且 lifecycle 为 active，才继续成员证明、覆盖检查和封存。本例还假设后续就绪条件全部通过。',
  { publish: '交回有效条目', '私有 lifecycle': 'active · 通过检查', CONTENT_READY_CORPUS_SEALED: '已写入' },
  'StrictPrivateCorpusRuntime:794-810 StrictColdStartOrchestrator:730-748',
  '~StrictRecipePipelineFacade:145,211',
  '最终状态与后续日志间接覆盖封存。这里的局部判断直接见源码。',
  receipt,
);
const prepare = s(
  '22-04',
  '核对公开路由',
  '仍等待最终报告',
  '记录准备值与旧哈希',
  '准备日志持久化后才进入比较并交换。此例旧哈希匹配且新旧不同。若已是目标字节，另走恢复路径。旧值不符也不会强行替换。',
  { PUBLIC_CAS_PREPARED: '已写入', 公开路由: '已准备 · 尚未提交' },
  'StrictColdStartOrchestrator:902-920 PublicRouteCas:55-88',
  '=StrictRecipePipelineFacade:211',
  '日志顺序可查。旧值匹配条件取自比较函数。',
  strictContract,
);
const finish = s(
  '22-05',
  '切换并封账',
  '取得 FINALIZED',
  '已提交公开路由',
  '写入并回读校验后，记录 PUBLIC_CAS_COMMITTED，生成报告并封账。要确认某个条目可被某次查询命中，仍需独立检索。',
  { 公开路由: '已提交', 执行结果: 'FINALIZED', PUBLIC_CAS_COMMITTED: '已写入' },
  'PublicRouteCas:65-88 StrictColdStartOrchestrator:913-942',
  '=StrictRecipePipelineFacade:145,211 StrictResetAndPublicCas:249,250',
  '集成测试断言日志与报告。另一用例单独检查写回哈希，未按关键词查询。',
  strictContract,
);
export const strict = {
  id: 'strict',
  name: '严格发布',
  topics: ['22', '10', '11', '14'],
  kind: '严格生产集成夹具',
  question: '私有条目已经 active，公开路由切换了吗？',
  premise: '两例都走严格生产，需要发布私有候选。只改变 publish 的回执能否送达。正常例的其余检查均通过。',
  note: '这对集成测试使用独立私有库，未与批量路由或检索测试串联。回执丢失例中，数据库回查属于测试观察，生产流程在缺回执处已经停止。',
  scenes: [
    scenario(
      'lost',
      '丢失一份回执',
      'ok',
      HTTP,
      { 'publish 回执': '完成写入后返回 null' },
      [strictStart, privateWrite, lost],
      '私有库可读到 active。未写内容封存日志，也未准备公开切换。',
    ),
    scenario(
      'ok',
      '回执送达',
      'lost',
      HTTP,
      { 'publish 回执': '返回 active 条目' },
      [strictStart, privateWrite, ready, prepare, finish],
      '公开路由提交并封账，执行函数返回 FINALIZED。没有搜索命中断言。',
    ),
  ],
};
