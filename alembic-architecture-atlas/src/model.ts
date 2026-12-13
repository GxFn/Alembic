import {
  Search,
  Bookmark,
  Sun,
  Moon,
  Menu,
  ArrowRight,
  ArrowLeft,
  Layers,
  GitBranch,
  Box,
  Network,
  ChevronRight,
  ChevronDown,
  FileCode,
  Scan,
  Database,
  ShieldCheck,
  Workflow,
  Server,
  ArrowUpRight,
  BookOpen,
  PanelLeft,
  List,
  X,
  Grid2X2,
  Maximize,
  Minimize,
  ZoomIn,
  ZoomOut,
  Focus,
  RefreshCw,
  Link2,
  ExternalLink,
  Terminal,
  FlaskConical,
  Blocks,
  Waypoints,
  Settings2,
  Radio,
  Route,
  Telescope,
  History,
  Code2,
  Braces,
  Check,
  Table2,
  Library,
  Share2,
  Binary,
} from 'lucide';
const icons = {
  Search,
  Bookmark,
  Sun,
  Moon,
  Menu,
  ArrowRight,
  ArrowLeft,
  Layers,
  GitBranch,
  Box,
  Network,
  ChevronRight,
  ChevronDown,
  FileCode,
  Scan,
  Database,
  ShieldCheck,
  Workflow,
  Server,
  ArrowUpRight,
  BookOpen,
  PanelLeft,
  List,
  X,
  Grid2X2,
  Maximize,
  Minimize,
  ZoomIn,
  ZoomOut,
  Focus,
  RefreshCw,
  Link2,
  ExternalLink,
  Terminal,
  FlaskConical,
  Blocks,
  Waypoints,
  Settings2,
  Radio,
  Route,
  Telescope,
  History,
  Code2,
  Braces,
  Check,
  Table2,
  Library,
  Share2,
  Binary,
};
export type Icon = keyof typeof icons;
export function ico(name: Icon, size = 17) {
  const [tag, attrs, children] = icons[name];
  const props = (a: Record<string, number | string>) =>
    Object.entries(a)
      .filter(([k]) => k !== 'key' && k !== 'width' && k !== 'height')
      .map(([k, v]) => k + '="' + v + '"')
      .join(' ');
  return `<svg aria-hidden="true" width="${size}" height="${size}" ${props(attrs)}>${children
    ?.map(
      ([t, a]) =>
        '<' +
        t +
        ' ' +
        Object.entries(a)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')}</svg>`;
}
export const esc = (s: unknown) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export const base = (f: string) =>
  f.startsWith('@') ? f.split('/').slice(1).join('/') : f.split('/').at(-1)!;
export const $ = <T extends HTMLElement = HTMLElement>(s: string, p: ParentNode = document) =>
  p.querySelector<T>(s)!;
export const $$ = <T extends HTMLElement = HTMLElement>(s: string, p: ParentNode = document) =>
  Array.from(p.querySelectorAll<T>(s));
export const btn = (id: string, name: Icon, label: string, show = false) =>
  `<button type="button" data-act="${id}" title="${label}" aria-label="${label}">${ico(name)}${show ? label : ''}</button>`;
export const hash = () => new URLSearchParams(location.hash.split('?')[1]);
export const go = (h: string) => {
  if (h !== location.hash) {
    location.hash = h;
  }
};
export function param(obj: Record<string, string>) {
  const s = hash();
  for (const [k, v] of Object.entries(obj)) {
    if (v) {
      s.set(k, v);
    } else {
      s.delete(k);
    }
  }
  return location.hash.split('?')[0] + (s.size ? '?' + s.toString() : '');
}
export type Ref = {
  path: string;
  line: number;
  end: number;
  symbol: { name: string; line: number; kind: string };
  scope: string;
  code: string;
};
export type Evidence = {
  id: string;
  from: string;
  to: string;
  label: string;
  desc: string;
  coverage: string;
  reason: string;
  refs: Ref[];
  test?: { path: string; line: number; end: number; owner: string; matcher: string; code: string } | null;
};
export type Dep = {
  id: string;
  from: string;
  to: string;
  line: number;
  end: number;
  spec: string;
  style: string;
  owner: string;
  snippet: string;
  member: {
    name: string;
    local?: string;
    type: boolean;
    uses: { line: number; owner: string; role: string }[];
  }[];
};
export type Scenario = {
  key: string;
  question: string;
  options: {
    name: string;
    facts: string;
    answer: string;
    evidence: string;
    trace: string[];
    pathLabel: string[];
    focus: number;
    halt?: string;
    coverage: string;
    reason: string;
    test?: Evidence['test'];
    label?: string;
  }[];
};
export type Doc = {
  id: string;
  topic: string;
  group: string;
  title: string;
  question: string;
  diagramId: string;
  viewType: string;
  truthKind: string;
  reviewDepth: string;
  verifiedAt: string;
  sourcePaths: string[];
  schemaPaths: string[];
  testPaths: string[];
  related: string[];
  html: string;
  file: string;
  sourceFingerprint: string;
  refreshTriggers: string[];
  graph: {
    reading?: string;
    entryPaths?: { entry: string; key: string; choice: number; text: string }[];
    subject: string;
    nodes: { name: string; ref: Ref; evidence: string }[];
    edges: Evidence[];
    selected: string[];
    fileRouting?: 'shared-trunks';
    placement?: 'SIMPLE' | 'NETWORK_SIMPLEX';
    order?: 'NONE' | 'NODES_AND_EDGES';
    right?: boolean;
    plan?: {
      width: number;
      height: number;
      nodes: Record<string, [number, number]>;
      routes: Record<string, { points: [number, number][]; label: [number, number] }>;
    };
    compact?: boolean;
    ids?: string[];
    cases: Scenario[];
  };
};
export type Data = {
  flows: import('./flows').Flow[];
  slices: Record<string, Record<number, string>>;
  entries: {
    kind: string;
    path: string;
    line: number;
    file: string;
    end: number;
    handler: number;
    handlerEnd: number;
    symbol: string;
    args: string[];
    mount: number;
    id: string;
  }[];
  files: Record<
    string,
    {
      section: string;
      lines: number;
      defs: { name: string; line: number; kind: string; exported: boolean }[];
    }
  >;
  docs: Doc[];
  edges: Dep[];
  version: string;
  baselineCommit: string;
  gaps: string[];
  other: { f: string; line: number; expr: string }[];
  reviewed: number;
  inventory: number;
};
export const data = {} as Data;
export const doc = (id: string) => data.docs.find((d) => d.id === id);
export const kind = (f: string) =>
  data.files[f]?.section ||
  (f.startsWith('unresolved:')
    ? '待解析'
    : f.startsWith('@alembic/')
      ? '工作区包'
      : f.startsWith('node:')
        ? 'Node 内置'
        : '外部依赖');
export const palette = ['#a99aff', '#69d8c8', '#83b5ff', '#f2bc75', '#d99ceb', '#77d6ac', '#aeb8cc'];
export function tint(f: string) {
  const n = ['入口', '应用编排', '宿主服务', '存储与设施', '工具', '工作区包'].indexOf(kind(f));
  return palette[n < 0 ? 6 : n];
}
export const depOf = (d: Doc) => data.edges.filter((e) => d.graph.ids?.includes(e.id));
export const loc = (url: string, text: string) => `<a href="${esc(url)}">${esc(text)}</a>`;
export const browse = (f: string) => '#/file?path=' + encodeURIComponent(f);
export const read = (s: string) => '#/doc/' + s;
export function info(msg: string) {
  $('#notice').textContent = msg;
  setTimeout(() => {
    if ($('#notice').textContent === msg) {
      $('#notice').textContent = '';
    }
  }, 2300);
}
export function copy(s = location.href) {
  navigator.clipboard
    .writeText(s)
    .then(() => info('已复制当前链接'))
    .catch(() => info('复制受限，请复制地址栏链接'));
}

// 选项可以比通用业务边更具体。未找到该分支的断言时，不沿用相反分支的测试。
export function activeCase(d: Doc | undefined, q = hash()) {
  const group = d?.graph.cases.find((c) => c.key === q.get('case'));
  return group?.options[Number(q.get('choice') || 0)];
}
export function caseEvidence(edge: Evidence, d: Doc | undefined, q = hash()): Evidence {
  const branch = activeCase(d, q);
  if (!branch || branch.evidence !== edge.id) {
    return edge;
  }
  return {
    ...edge,
    label: branch.label || edge.label,
    to: branch.halt || edge.to,
    refs: [edge.refs[branch.focus], ...edge.refs.filter((_, i) => i !== branch.focus)],
    desc: branch.facts + '。' + branch.answer,
    coverage: branch.coverage,
    reason: branch.reason,
    test: branch.test,
  };
}
