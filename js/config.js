'use strict';

/* ==========================================================================
   墨板 · 配置、图标与默认样式
   ========================================================================== */

const APP_NAME = '墨板';
const STORAGE_KEY = 'moban-whiteboard:v1';
const WORKSPACE_KEY = 'moban-whiteboard:workspace:v1';
const BOARD_STORAGE_PREFIX = 'moban-whiteboard:board:';
const USER_INDEX_KEY = 'moban-whiteboard:users:v1';
const USER_STORAGE_PREFIX = 'moban-whiteboard:user:';
const CONNECTOR_SHAPES_KEY = 'moban-whiteboard:connector-shapes:v1';
const FONT_FAMILY = "'Segoe UI', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', sans-serif";

const TOOL_GROUPS = [
  ['select', 'hand'],
  ['pen', 'eraser'],
  ['line', 'shape', 'mindmap', 'table', 'text', 'todo', 'comment'],
  ['markdown', 'filelink']
];

const TOOLS = {
  select: { label: '选择', shortcut: 'V', icon: 'cursor' },
  hand: { label: '抓手', shortcut: 'H', icon: 'hand' },
  pen: { label: '画笔', shortcut: 'P', icon: 'pen' },
  eraser: { label: '橡皮', shortcut: 'E', icon: 'eraser' },
  line: { label: '连线', shortcut: 'L', icon: 'line' },
  shape: { label: '形状', shortcut: 'S', icon: 'workflow' },
  mindmap: { label: '思维导图', shortcut: 'M', icon: 'mindmap' },
  table: { label: '表格', shortcut: 'B', icon: 'table' },
  text: { label: '文本', shortcut: 'T', icon: 'text' },
  todo: { label: '待办', shortcut: 'D', icon: 'todo' },
  comment: { label: '批注', shortcut: 'A', icon: 'comment' },
  markdown: { label: 'Markdown', shortcut: 'K', icon: 'markdown' },
  filelink: { label: '文件链接', shortcut: 'F', icon: 'link' }
};

const TOOL_ORDER = TOOL_GROUPS.flat();

const TOOL_HINTS = {
  select: '拖动选择 · 双击空白写文字 · 空格拖动画布',
  hand: '按住拖动画布 · 滚轮也可以平移',
  pen: '按住鼠标自由绘制，松开完成一笔',
  eraser: '点击或划过对象即可擦除',
  line: '从起点拖到终点，端点可吸附到对象',
  shape: '在画布上拖出形状 · 左侧分组可选常用图形 / 流程图',
  mindmap: '点击空白处新建导图 · 点击已有节点可添加子主题',
  table: '拖选行列创建表格，也可在画布拖出 · 双击单元格开始编辑',
  text: '点击画布输入文字 · Ctrl + Enter 完成输入',
  todo: '点击画布添加待办清单 · 保存后可直接勾选',
  comment: '点击对象/空白处，或右键任意对象添加批注 · Esc 退出',
  markdown: '粘贴或输入 Markdown · 插入后可双击编辑'
};

const SHAPE_GROUPS = [
  {
    key: 'common',
    title: '常用图形',
    hint: '基础形状',
    items: ['rect', 'roundRect', 'ellipse', 'diamond', 'triangle', 'arrow', 'star']
  },
  {
    key: 'flow',
    title: '流程图',
    hint: '常用形状',
    items: ['terminal', 'process', 'decision', 'data', 'document', 'database', 'manual', 'preparation', 'connector', 'note']
  }
];

const SHAPE_ORDER = SHAPE_GROUPS.flatMap((group) => group.items);
const COMMON_SHAPE_IDS = new Set(SHAPE_GROUPS.find((group) => group.key === 'common').items);
const DEFAULT_CONNECTOR_SHAPE_IDS = ['rect', 'roundRect', 'ellipse', 'diamond', 'terminal', 'process', 'decision', 'note'];

const SHAPE_DEFS = {
  rect: { name: '矩形', fill: '#ffffff' },
  roundRect: { name: '圆角矩形', fill: '#ffffff' },
  ellipse: { name: '椭圆', fill: '#ffffff' },
  diamond: { name: '菱形', fill: '#ffffff' },
  triangle: { name: '三角形', fill: '#ffffff' },
  arrow: { name: '箭头', fill: '#ffffff' },
  star: { name: '星形', fill: '#ffffff' },
  terminal: { name: '开始/结束', fill: '#e3f6ee' },
  process: { name: '处理', fill: '#ffffff' },
  decision: { name: '判断', fill: '#fff4dc' },
  data: { name: '输入/输出', fill: '#e8f1ff' },
  document: { name: '文档', fill: '#efeaff' },
  database: { name: '数据库', fill: '#e2f7f8' },
  manual: { name: '手动操作', fill: '#fdeaf4' },
  preparation: { name: '准备', fill: '#ecfdf0' },
  connector: { name: '连接点', fill: '#ffffff' },
  note: { name: '便签', fill: '#fff2b2' }
};

const SHAPE_DEFAULT_SIZES = {
  rect: [168, 96],
  roundRect: [168, 96],
  ellipse: [160, 104],
  diamond: [176, 112],
  triangle: [152, 120],
  arrow: [196, 88],
  star: [136, 132],
  terminal: [152, 56],
  process: [172, 88],
  decision: [196, 108],
  data: [172, 88],
  document: [176, 96],
  database: [166, 96],
  manual: [172, 88],
  preparation: [172, 88],
  connector: [84, 84],
  note: [188, 112]
};

const FLOW_SUCCESSOR_SHAPES = new Set([
  'terminal',
  'process',
  'decision',
  'data',
  'document',
  'database',
  'manual',
  'preparation',
  'connector'
]);

const FILE_LINK_DEFAULT_SIZE = { width: 320, height: 68 };
const TABLE_DEFAULT_SIZE = { width: 480, height: 186 };

const MIND_THEMES = [
  { name: '靛蓝', accent: '#4f46e5', line: '#a5b4fc', soft: '#eef2ff', pale: '#f8faff', c2: '#7c3aed' },
  { name: '松石', accent: '#0f766e', line: '#5eead4', soft: '#f0fdfa', pale: '#f7fffd', c2: '#14b8a6' },
  { name: '柑橘', accent: '#ea580c', line: '#fdba74', soft: '#fff7ed', pale: '#fffbf6', c2: '#f59e0b' },
  { name: '莓果', accent: '#db2777', line: '#f9a8d4', soft: '#fdf2f8', pale: '#fff8fc', c2: '#f472b6' },
  { name: '琥珀', accent: '#b7791f', line: '#f6d860', soft: '#fffbeb', pale: '#fffdf5', c2: '#eab308' },
  { name: '石墨', accent: '#334155', line: '#cbd5e1', soft: '#f1f5f9', pale: '#fafafa', c2: '#64748b' }
];

const STROKE_SWATCHES = [
  '#1f2937', '#475569', '#64748b', '#b91c1c', '#ea580c',
  '#b45309', '#15803d', '#0e7490', '#2563eb', '#6d28d9', '#be185d'
];

const FILL_SWATCHES = [
  '#ffffff', '#f8fafc', '#f1f5f9', '#e2e8f0', '#fee2e2',
  '#ffedd5', '#fef3c7', '#dcfce7', '#dbeafe', '#ede9fe', '#fce7f3'
];

const TEXT_SWATCHES = [
  '#1f2937', '#475569', '#64748b', '#b91c1c', '#b45309',
  '#15803d', '#0e7490', '#2563eb', '#6d28d9', '#be185d', '#ffffff'
];

const CANVAS_BG_DEFAULT = '#f6f4ee';
const CANVAS_BG_SWATCHES = [
  '#f6f4ee', '#ffffff', '#fbfaf7', '#f3f4f6', '#eef2ff',
  '#ecfdf5', '#fff7ed', '#fdf2f8', '#fef2f2', '#1f2937', '#0f172a'
];

const COMMENT_STYLE = {
  width: 236,
  paddingX: 14,
  paddingY: 12,
  headerHeight: 18,
  headerGap: 6,
  iconSize: 14,
  fontSize: 13,
  lineHeightFactor: 1.5,
  maxLines: 7,
  sideGap: 16,
  topGap: 4,
  cardGap: 10,
  badgeRadius: 11,
  badgeOffset: 2,
  background: '#fffdf7',
  border: '#ecd6ae',
  accent: '#b45309',
  text: '#334155',
  shadow: 'rgba(15, 23, 42, 0.14)',
  headerLabel: '批注'
};

const TEXT_SCROLL_VISIBLE_LINES = 6;
const TEXT_FRAME_PAD = 6;
const TEXT_FRAME_RADIUS = 9;

const DEFAULT_TOOL_SETTINGS = {
  pen: { stroke: '#334155', strokeWidth: 3 },
  shape: { shape: 'process', stroke: '#475569', strokeWidth: 2, fontSize: 18 },
  line: {
    stroke: '#475569',
    strokeWidth: 2,
    routing: 'straight',
    startArrow: false,
    endArrow: true,
    dashed: false
  },
  text: {
    textColor: '#1f2937',
    fontSize: 20,
    fontWeight: 400,
    fontStyle: 'normal',
    textAlign: 'left'
  },
  table: {
    stroke: '#cbd5e1',
    strokeWidth: 1.5,
    fontSize: 15,
    header: true
  },
  mindmap: { theme: 0, fontSize: 17 }
};

const ELEMENT_TYPE_LABELS = {
  shape: '流程图',
  text: '文本',
  todo: '待办',
  table: '表格',
  ink: '手绘',
  line: '连线',
  mindmap: '思维导图',
  markdown: 'Markdown',
  filelink: '文件链接'
};

const ELEMENT_TYPE_ICONS = {
  shape: 'workflow',
  text: 'text',
  todo: 'todo',
  table: 'table',
  ink: 'pen',
  line: 'line',
  mindmap: 'mindmap',
  markdown: 'markdown',
  filelink: 'link'
};

/* ---------- Inline SVG icons (24 × 24, stroked) ---------- */

const ICONS = {
  cursor: '<path d="M4.04 4.69a.5.5 0 0 1 .65-.65l16 6.5a.5.5 0 0 1-.06.95l-6.13 1.58a2 2 0 0 0-1.43 1.44l-1.58 6.13a.5.5 0 0 1-.95.06z"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/><path d="m15 5 4 4"/>',
  eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  line: '<path d="M5.5 18.5 18.5 5.5"/><circle cx="5.5" cy="18.5" r="2.1"/><circle cx="18.5" cy="5.5" r="2.1"/>',
  workflow: '<rect x="3" y="3" width="8" height="8" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  mindmap: '<circle cx="5.5" cy="12" r="2.5"/><circle cx="18.5" cy="5.5" r="2.4"/><circle cx="18.5" cy="18.5" r="2.4"/><path d="M7.8 11.1 16.2 6.3"/><path d="M7.8 12.9 16.2 17.7"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  todo: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
  markdown: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6.3 15V9l2.35 2.7L11 9v6"/><path d="M15.4 9v5.4m-2.1-2.1 2.1 2.1 2.1-2.1"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  externalLink: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.6-3 4"/><path d="M12 17h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  panelRight: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/><path d="M5 3v4M3 5h4"/><path d="M19 17v4M17 19h4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-4.5-4.5L6 21"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  scroll: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 7v8M9 12l3 3 3-3"/>',
  front: '<path d="m17 11-5-5-5 5"/><path d="m17 18-5-5-5 5"/>',
  back: '<path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/>',
  alignLeft: '<path d="M3 6h18M3 12h12M3 18h15"/>',
  alignCenter: '<path d="M3 6h18M6 12h12M4 18h16"/>',
  alignRight: '<path d="M3 6h18M9 12h12M6 18h15"/>',
  bold: '<path d="M6 4h7a4 4 0 0 1 0 8H6z"/><path d="M6 12h8a4 4 0 0 1 0 8H6z"/>',
  italic: '<path d="M19 4h-9M14 20H5M15 4 9 20"/>',
  underline: '<path d="M6 4v6a6 6 0 0 0 12 0V4"/><path d="M4 20h16"/>',
  strike: '<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><path d="M4 12h16"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  listOrdered: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1.5"/>',
  listTodo: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8M13 12h8M13 18h8"/>',
  quote: '<path d="M3 21c3 0 7-1 7-8V5H4v6h5"/><path d="M15 21c3 0 7-1 7-8V5h-6v6h5"/>',
  codeBlock: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9-3 3 3 3"/><path d="m14 9 3 3-3 3"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  circleInfo: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 13h6M8 17h8"/>'
};

/**
 * Build an inline SVG icon string.
 * @param {string} name key in ICONS
 * @param {number} [size=18]
 * @param {number} [strokeWidth=1.8]
 */
function icon(name, size = 18, strokeWidth = 1.8) {
  const paths = ICONS[name] || ICONS.circleInfo;
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}
