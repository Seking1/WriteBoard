'use strict';

/* ==========================================================================
   墨板 · 核心：状态、几何、测量、布局与持久化
   ========================================================================== */

let state = null;
let app = {};
let userIndex = { version: 1, activeUserId: null, users: [], legacyMigrated: false };
let workspaceIndex = { version: 1, activeId: null, openIds: [], boards: {} };
let history = [];
let historyIndex = -1;
let interaction = null;
let clipboard = null;
let spaceDown = false;
let idCounter = 0;
let measureContext = null;
let saveTimer = null;
const mindLayoutCache = new WeakMap();
const textLayoutCache = new WeakMap();
const commentBoundsInProgress = new Set();

const ATTACHABLE_TYPES = new Set(['shape', 'text', 'table', 'mindmap', 'filelink', 'markdown', 'todo', 'ink']);
const FILE_LINK_SCHEMES = new Set(['http:', 'https:', 'file:', 'mailto:']);

/* ---------- Small utilities ---------- */

function uid(prefix = 'el') {
  idCounter += 1;
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${random}`;
}

function deepClone(value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch (error) {
      /* fall through to JSON clone */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function num(value, fallback, min = -Infinity, max = Infinity) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHTML(value).replace(/\n/g, '&#10;');
}

function isTextEditing() {
  return Boolean(state && state.editing);
}

function validColor(value, fallback, allowNone = true) {
  if (typeof value !== 'string') return fallback;
  const color = value.trim().toLowerCase();
  if (allowNone && (color === 'none' || color === 'transparent')) return 'none';
  if (/^#[0-9a-f]{6}$/.test(color)) return color;
  if (/^#[0-9a-f]{3}$/.test(color)) {
    return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
  }
  return fallback;
}

function colorForInput(value, fallback = '#1f2937') {
  const color = validColor(value, fallback, false);
  return color || fallback;
}

function canvasPatternColors(backgroundColor) {
  const color = validColor(backgroundColor, CANVAS_BG_DEFAULT, false);
  const red = parseInt(color.slice(1, 3), 16);
  const green = parseInt(color.slice(3, 5), 16);
  const blue = parseInt(color.slice(5, 7), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  if (luminance < 0.5) {
    return {
      dot: 'rgba(255, 255, 255, 0.28)',
      grid: 'rgba(255, 255, 255, 0.13)'
    };
  }
  return {
    dot: '#d8d3c8',
    grid: 'rgba(151, 143, 128, 0.15)'
  };
}

function getMeasureContext() {
  if (!measureContext) {
    measureContext = document.createElement('canvas').getContext('2d');
  }
  return measureContext;
}

function fontString(fontSize, weight = 400, italic = false) {
  return `${italic ? 'italic ' : ''}${weight} ${fontSize}px ${FONT_FAMILY}`;
}

/* ---------- File links ---------- */

function cleanFileLinkInput(value) {
  let text = String(value ?? '').trim();
  if (text.length >= 2) {
    const first = text[0];
    const last = text[text.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      text = text.slice(1, -1).trim();
    }
  }
  if (/^\\\\\?\\[A-Za-z]:/.test(text)) text = text.slice(4);
  return text;
}

function encodePathSegments(path) {
  return path
    .split('/')
    .map((segment, index) => (index === 0 && /^[A-Za-z]:$/.test(segment) ? segment : encodeURIComponent(segment)))
    .join('/');
}

function normalizeFileLinkHref(value) {
  const text = cleanFileLinkInput(value);
  if (!text) return '';

  if (/^[A-Za-z]:[\\/]/.test(text)) {
    return `file:///${encodePathSegments(text.replace(/\\/g, '/'))}`;
  }

  if (text.startsWith('\\\\')) {
    const parts = text
      .slice(2)
      .replace(/\\/g, '/')
      .split('/')
      .filter(Boolean);
    const host = parts.shift() || '';
    return `file://${encodeURIComponent(host)}${parts.length ? `/${parts.map((part) => encodeURIComponent(part)).join('/')}` : ''}`;
  }

  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(text)) {
    const colon = text.indexOf(':');
    const scheme = text.slice(0, colon + 1).toLowerCase();
    if (!FILE_LINK_SCHEMES.has(scheme)) return '';
    try {
      return new URL(text).href;
    } catch (error) {
      return '';
    }
  }

  if (text.startsWith('/')) {
    return `file://${text.split('/').map((segment) => encodeURIComponent(segment)).join('/')}`;
  }

  return text;
}

function fileLinkIsLocal(href) {
  return /^file:/i.test(href);
}

function fileLinkDefaultLabel(value) {
  const text = cleanFileLinkInput(value);
  if (!text) return '文件链接';
  const schemeMatch = text.match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
  const scheme = schemeMatch ? schemeMatch[1].toLowerCase() : '';

  try {
    if (scheme === 'http' || scheme === 'https') {
      const parsed = new URL(text);
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length) return decodeURIComponent(parts[parts.length - 1]) || parsed.hostname || '文件链接';
      return parsed.hostname || '文件链接';
    }
    if (scheme === 'file') {
      const parsed = new URL(text);
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length) return decodeURIComponent(parts[parts.length - 1]) || '文件链接';
    }
  } catch (error) {
    /* fall through to a simple path extraction */
  }

  const candidate = text.split(/[?#]/)[0].replace(/\\/g, '/').replace(/\/+$/u, '');
  const parts = candidate.split('/').filter(Boolean);
  const last = parts[parts.length - 1];
  return last && last !== scheme ? last : text || '文件链接';
}

/* ---------- State ---------- */

function createDefaultState() {
  return {
    version: 1,
    title: '未命名白板',
    background: 'dots',
    backgroundColor: CANVAS_BG_DEFAULT,
    elements: [],
    comments: [],
    view: { x: 96, y: 64, scale: 1 },
    tool: 'select',
    toolSettings: deepClone(DEFAULT_TOOL_SETTINGS),
    selectedIds: [],
    activeMind: null,
    editing: null
  };
}

state = createDefaultState();

function commentTargetLabel(targetId, targetNodeId = null) {
  const target = targetId ? getElement(targetId) : null;
  if (!target) return '画布';
  const snippet = (value, limit = 16) => {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, limit) : '';
  };
  if (target.type === 'shape') {
    const name = SHAPE_DEFS[target.shape]?.name || '形状';
    const text = snippet(target.text);
    return text ? `${name}「${text}」` : name;
  }
  if (target.type === 'text') {
    const text = snippet(target.text);
    return text ? `文本「${text}」` : '文本';
  }
  if (target.type === 'markdown') {
    const first = String(target.source || '').split('\n').find((line) => line.trim()) || '';
    const text = snippet(first.replace(/^#{1,6}\s*/, ''));
    return text ? `Markdown 卡片「${text}」` : 'Markdown 卡片';
  }
  if (target.type === 'filelink') {
    const text = snippet(target.label);
    return text ? `文件链接「${text}」` : '文件链接';
  }
  if (target.type === 'todo') {
    const text = snippet(target.title);
    return text ? `待办「${text}」` : '待办';
  }
  if (target.type === 'mindmap') {
    const nodeId = targetNodeId || target.tree?.id || '';
    const found = nodeId ? findMindNode(target.tree, nodeId) : null;
    const text = snippet(found?.node?.text || target.tree?.text);
    return text ? `思维导图主题「${text}」` : '思维导图主题';
  }
  if (target.type === 'table') {
    const header = snippet(target.cells?.[0]?.[0]);
    return header ? `表格「${header}」` : '表格';
  }
  return ELEMENT_TYPE_LABELS[target.type] || '对象';
}

function getElement(id) {
  if (!id) return null;
  return state.elements.find((element) => element.id === id) || null;
}

function selectedElements() {
  return state.selectedIds.map(getElement).filter(Boolean);
}

function getSelectedElements() {
  return selectedElements();
}

/* ---------- Tool settings ---------- */

function normalizeToolSettings(raw) {
  const result = deepClone(DEFAULT_TOOL_SETTINGS);
  if (!raw || typeof raw !== 'object') return result;

  const pen = raw.pen || {};
  result.pen.stroke = validColor(pen.stroke, result.pen.stroke, false);
  result.pen.strokeWidth = num(pen.strokeWidth, result.pen.strokeWidth, 1, 30);

  const shape = raw.shape || {};
  result.shape.shape = SHAPE_DEFS[shape.shape] ? shape.shape : result.shape.shape;
  result.shape.stroke = validColor(shape.stroke, result.shape.stroke, false);
  result.shape.strokeWidth = num(shape.strokeWidth, result.shape.strokeWidth, 1, 20);
  result.shape.fontSize = num(shape.fontSize, result.shape.fontSize, 8, 96);

  const line = raw.line || {};
  result.line.stroke = validColor(line.stroke, result.line.stroke, false);
  result.line.strokeWidth = num(line.strokeWidth, result.line.strokeWidth, 1, 20);
  result.line.routing = ['straight', 'elbow', 'curve'].includes(line.routing) ? line.routing : 'straight';
  result.line.startArrow = Boolean(line.startArrow);
  result.line.endArrow = line.endArrow === undefined ? result.line.endArrow : Boolean(line.endArrow);
  result.line.dashed = Boolean(line.dashed);

  const text = raw.text || {};
  result.text.textColor = validColor(text.textColor, result.text.textColor, false);
  result.text.fontSize = num(text.fontSize, result.text.fontSize, 8, 120);
  result.text.fontWeight = [400, 500, 600, 700, 800].includes(Number(text.fontWeight))
    ? Number(text.fontWeight)
    : result.text.fontWeight;
  result.text.fontStyle = text.fontStyle === 'italic' ? 'italic' : 'normal';
  result.text.textAlign = ['left', 'center', 'right'].includes(text.textAlign) ? text.textAlign : 'left';

  const table = raw.table || {};
  result.table.stroke = validColor(table.stroke, result.table.stroke, false);
  result.table.strokeWidth = num(table.strokeWidth, result.table.strokeWidth, 1, 20);
  result.table.fontSize = num(table.fontSize, result.table.fontSize, 8, 60);
  result.table.header = table.header === undefined ? result.table.header : Boolean(table.header);

  const mind = raw.mindmap || {};
  result.mindmap.theme = Math.round(num(mind.theme, result.mindmap.theme, 0, MIND_THEMES.length - 1));
  result.mindmap.fontSize = num(mind.fontSize, result.mindmap.fontSize, 10, 40);

  return result;
}

/* ---------- Element normalisation ---------- */

function normalizeMindTree(raw) {
  const usedIds = new Set();
  let counter = 0;

  function nextId() {
    counter += 1;
    return `n_${Date.now().toString(36)}_${counter}_${Math.random().toString(36).slice(2, 5)}`;
  }

  function normalizeNode(rawNode, depth) {
    if (!rawNode || typeof rawNode !== 'object' || depth > 30) return null;
    let id = typeof rawNode.id === 'string' && rawNode.id ? rawNode.id : nextId();
    if (usedIds.has(id)) id = nextId();
    usedIds.add(id);
    const children = Array.isArray(rawNode.children)
      ? rawNode.children.map((child) => normalizeNode(child, depth + 1)).filter(Boolean)
      : [];
    let side = null;
    if (depth === 1) side = rawNode.side === 'left' || rawNode.side === 'right' ? rawNode.side : null;
    return {
      id,
      text: typeof rawNode.text === 'string' ? rawNode.text : '',
      side,
      children
    };
  }

  const root = normalizeNode(raw, 0);
  if (!root) return { id: nextId(), text: '中心主题', side: null, children: [] };
  root.side = null;
  root.children.forEach((child, index) => {
    if (!child.side) child.side = index % 2 === 0 ? 'right' : 'left';
  });
  return root;
}

function normalizeElement(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : uid('el');

  if (type === 'shape') {
    const shape = SHAPE_DEFS[raw.shape] ? raw.shape : 'process';
    const style = raw.style || {};
    return {
      id,
      type: 'shape',
      shape,
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      w: num(raw.w, 170, 30, 8000),
      h: num(raw.h, 92, 24, 8000),
      text: typeof raw.text === 'string' ? raw.text : '',
      style: {
        fill: validColor(style.fill, SHAPE_DEFS[shape].fill, true),
        stroke: validColor(style.stroke, '#475569', false),
        strokeWidth: num(style.strokeWidth, 2, 1, 20),
        fontSize: num(style.fontSize, 18, 8, 96),
        textColor: validColor(style.textColor, '#1f2937', false)
      }
    };
  }

  if (type === 'text') {
    const style = raw.style || {};
    const weight = [400, 500, 600, 700, 800].includes(Number(style.fontWeight))
      ? Number(style.fontWeight)
      : 400;
    const element = {
      id,
      type: 'text',
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      w: num(raw.w, 240, 16, 8000),
      h: num(raw.h, 34, 16, 8000),
      text: typeof raw.text === 'string' ? raw.text : '',
      style: {
        textColor: validColor(style.textColor, '#1f2937', false),
        fontSize: num(style.fontSize, 20, 8, 120),
        fontWeight: weight,
        fontStyle: style.fontStyle === 'italic' ? 'italic' : 'normal',
        textAlign: ['left', 'center', 'right'].includes(style.textAlign) ? style.textAlign : 'left',
        lineHeight: 1.5
      }
    };
    syncTextElement(element);
    return element;
  }

  if (type === 'table') {
    const style = raw.style || {};
    const rows = Math.round(num(raw.rows, 3, 1, 80));
    const cols = Math.round(num(raw.cols, 3, 1, 20));
    const rawCells = Array.isArray(raw.cells) ? raw.cells : [];
    const cells = [];
    for (let row = 0; row < rows; row += 1) {
      const line = [];
      const sourceRow = Array.isArray(rawCells[row]) ? rawCells[row] : [];
      for (let col = 0; col < cols; col += 1) {
        line.push(typeof sourceRow[col] === 'string' ? sourceRow[col] : sourceRow[col] == null ? '' : String(sourceRow[col]));
      }
      cells.push(line);
    }
    return {
      id,
      type: 'table',
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      w: num(raw.w, 480, 120, 8000),
      h: num(raw.h, 190, 60, 8000),
      rows,
      cols,
      cells,
      style: {
        fill: validColor(style.fill, '#ffffff', true),
        stroke: validColor(style.stroke, '#cbd5e1', false),
        strokeWidth: num(style.strokeWidth, 1.5, 1, 20),
        headerFill: validColor(style.headerFill, '#f8fafc', true),
        fontSize: num(style.fontSize, 15, 8, 60),
        textColor: validColor(style.textColor, '#1f2937', false),
        header: style.header === undefined ? (raw.header === undefined ? true : Boolean(raw.header)) : Boolean(style.header)
      }
    };
  }

  if (type === 'ink') {
    let points = Array.isArray(raw.points)
      ? raw.points
          .filter((point) => Array.isArray(point) && point.length >= 2 && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1])))
          .map((point) => [Number(point[0]), Number(point[1])])
      : [];
    if (!points.length) return null;
    const style = raw.style || {};
    const framed = ['x', 'y', 'w', 'h'].every((key) => Number.isFinite(Number(raw[key])));
    let x = num(raw.x, 0);
    let y = num(raw.y, 0);
    let w = num(raw.w, 1, 1, 8000);
    let h = num(raw.h, 1, 1, 8000);
    if (!framed) {
      const xs = points.map((point) => point[0]);
      const ys = points.map((point) => point[1]);
      x = Math.min(...xs);
      y = Math.min(...ys);
      w = Math.max(1, Math.max(...xs) - x);
      h = Math.max(1, Math.max(...ys) - y);
      points = points.map((point) => [point[0] - x, point[1] - y]);
    }
    points = points.map((point) => [round2(point[0]), round2(point[1])]);
    return {
      id,
      type: 'ink',
      x,
      y,
      w,
      h,
      points,
      style: {
        stroke: validColor(style.stroke, '#334155', false),
        strokeWidth: num(style.strokeWidth, 3, 1, 40),
        opacity: num(style.opacity, 1, 0.1, 1)
      }
    };
  }

  if (type === 'line') {
    const style = raw.style || {};
    return {
      id,
      type: 'line',
      x1: num(raw.x1, 0),
      y1: num(raw.y1, 0),
      x2: num(raw.x2, 0),
      y2: num(raw.y2, 0),
      startId: typeof raw.startId === 'string' && raw.startId ? raw.startId : null,
      endId: typeof raw.endId === 'string' && raw.endId ? raw.endId : null,
      startNodeId: typeof raw.startNodeId === 'string' && raw.startNodeId ? raw.startNodeId : null,
      endNodeId: typeof raw.endNodeId === 'string' && raw.endNodeId ? raw.endNodeId : null,
      style: {
        stroke: validColor(style.stroke, '#475569', false),
        strokeWidth: num(style.strokeWidth, 2, 1, 20),
        routing: ['straight', 'elbow', 'curve'].includes(style.routing) ? style.routing : 'straight',
        startArrow: Boolean(style.startArrow),
        endArrow: style.endArrow === undefined ? true : Boolean(style.endArrow),
        dashed: Boolean(style.dashed)
      }
    };
  }

  if (type === 'filelink') {
    const url = cleanFileLinkInput(raw.url);
    if (!url || !normalizeFileLinkHref(url)) return null;
    const label =
      typeof raw.label === 'string' && raw.label.trim()
        ? raw.label.trim().slice(0, 120)
        : fileLinkDefaultLabel(url);
    return {
      id,
      type: 'filelink',
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      w: num(raw.w, FILE_LINK_DEFAULT_SIZE.width, 180, 900),
      h: FILE_LINK_DEFAULT_SIZE.height,
      url,
      label
    };
  }

  if (type === 'markdown') {
    const source = typeof raw.source === 'string' ? raw.source.replace(/\r\n?/g, '\n') : '';
    if (!source.trim()) return null;
    const element = {
      id,
      type: 'markdown',
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      w: num(raw.w, MARKDOWN_DEFAULT_WIDTH, MARKDOWN_MIN_WIDTH, MARKDOWN_MAX_WIDTH),
      h: 1,
      source
    };
    syncMarkdownElement(element);
    return element;
  }

  if (type === 'todo') {
    const element = {
      id,
      type: 'todo',
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      w: num(raw.w, TODO_DEFAULT_WIDTH, TODO_MIN_WIDTH, TODO_MAX_WIDTH),
      h: 1,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 80) : '待办清单',
      items: normalizeTodoItems(raw.items)
    };
    syncTodoElement(element);
    return element;
  }

  if (type === 'mindmap') {
    return {
      id,
      type: 'mindmap',
      x: num(raw.x, 0),
      y: num(raw.y, 0),
      theme: Math.round(num(raw.theme, 0, 0, MIND_THEMES.length - 1)),
      fontSize: num(raw.fontSize, 17, 10, 40),
      tree: normalizeMindTree(raw.tree)
    };
  }

  return null;
}

function normalizeComments(rawComments, byId) {
  if (!Array.isArray(rawComments)) return [];
  const usedIds = new Set();
  const comments = [];

  for (const raw of rawComments.slice(0, 1000)) {
    if (!raw || typeof raw !== 'object') continue;
    const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 2000) : '';
    if (!text) continue;

    let id = typeof raw.id === 'string' && raw.id ? raw.id : uid('cmt');
    if (usedIds.has(id)) id = uid('cmt');
    usedIds.add(id);

    const requestedTargetId = typeof raw.targetId === 'string' && raw.targetId ? raw.targetId : null;
    const target = requestedTargetId ? byId.get(requestedTargetId) : null;
    const targetId = target ? target.id : null;
    let targetNodeId = null;
    if (target && target.type === 'mindmap') {
      const requestedNodeId = typeof raw.targetNodeId === 'string' && raw.targetNodeId ? raw.targetNodeId : '';
      targetNodeId = requestedNodeId && findMindNode(target.tree, requestedNodeId) ? requestedNodeId : target.tree?.id || null;
    }
    const x = num(raw.x, 0);
    const y = num(raw.y, 0);
    let offsetX = num(raw.offsetX, 0);
    let offsetY = num(raw.offsetY, 0);

    if (target && !(Number.isFinite(Number(raw.offsetX)) && Number.isFinite(Number(raw.offsetY)))) {
      const bounds = commentTargetAnchor(target, targetNodeId) || boundsOf(target);
      offsetX = Number.isFinite(Number(raw.x)) ? x - bounds.x : 0;
      offsetY = Number.isFinite(Number(raw.y)) ? y - bounds.y : 0;
    }

    comments.push({
      id,
      text,
      x,
      y,
      targetId,
      targetNodeId,
      offsetX: targetId ? offsetX : 0,
      offsetY: targetId ? offsetY : 0
    });
  }

  return comments;
}

function getCommentById(commentId) {
  if (!commentId || !Array.isArray(state.comments)) return null;
  return state.comments.find((comment) => comment.id === commentId) || null;
}

function commentWindowLayout(comment) {
  const contentWidth = Math.max(40, COMMENT_STYLE.width - COMMENT_STYLE.paddingX * 2);
  const lineHeight = COMMENT_STYLE.fontSize * COMMENT_STYLE.lineHeightFactor;
  const lines = fitTextLines(
    comment && comment.text ? comment.text : '',
    contentWidth,
    COMMENT_STYLE.fontSize,
    400,
    false,
    COMMENT_STYLE.maxLines,
    COMMENT_STYLE.lineHeightFactor
  );
  const height = COMMENT_STYLE.paddingY * 2 + COMMENT_STYLE.headerHeight + COMMENT_STYLE.headerGap + Math.max(1, lines.length) * lineHeight;
  return { w: COMMENT_STYLE.width, h: height, lines, lineHeight };
}

function getCommentTargetNodeId(comment) {
  if (!comment || !comment.targetId) return null;
  const target = getElement(comment.targetId);
  if (!target || target.type !== 'mindmap') return null;
  if (comment.targetNodeId && findMindNode(target.tree, comment.targetNodeId)) return comment.targetNodeId;
  return target.tree?.id || null;
}

function commentTargetKey(comment) {
  if (!comment || !comment.targetId) return '';
  const target = getElement(comment.targetId);
  if (target && target.type === 'mindmap') {
    return `${target.id}:${getCommentTargetNodeId(comment) || ''}`;
  }
  return comment.targetId;
}

function commentTargetAnchor(target, targetNodeId = null) {
  if (!target) return null;
  if (target.type === 'mindmap') {
    const nodeBounds = getMindNodeBounds(target, targetNodeId || target.tree?.id);
    if (nodeBounds) return nodeBounds;
  }
  return { ...boundsOf(target), side: 'right' };
}

function commentGroupKey(comment) {
  if (!comment) return '';
  return commentTargetKey(comment) || `free:${comment.id}`;
}

function getCommentGroups() {
  const comments = Array.isArray(state.comments) ? state.comments : [];
  const groups = [];
  const byKey = new Map();
  for (const comment of comments) {
    const key = commentGroupKey(comment);
    let group = byKey.get(key);
    if (!group) {
      const target = comment.targetId ? getElement(comment.targetId) : null;
      group = {
        key,
        targetId: target ? target.id : null,
        targetNodeId: target && target.type === 'mindmap' ? getCommentTargetNodeId(comment) : null,
        comments: []
      };
      byKey.set(key, group);
      groups.push(group);
    }
    group.comments.push(comment);
  }
  return groups;
}

function getCommentGroupByKey(key) {
  if (!key) return null;
  return getCommentGroups().find((group) => group.key === key) || null;
}

function getCommentGroupForComment(comment) {
  if (!comment) return null;
  return getCommentGroupByKey(commentGroupKey(comment));
}

function getCommentWindowBounds(comment) {
  const radius = COMMENT_STYLE.badgeRadius;
  const commentId = comment && comment.id;
  const freeBounds = () => ({
    x: (Number(comment.x) || 0) - radius,
    y: (Number(comment.y) || 0) - radius,
    w: radius * 2,
    h: radius * 2,
    cx: Number(comment.x) || 0,
    cy: Number(comment.y) || 0,
    anchored: false
  });
  if (commentId && commentBoundsInProgress.has(commentId)) return freeBounds();
  if (commentId) commentBoundsInProgress.add(commentId);
  try {
    const target = comment.targetId ? getElement(comment.targetId) : null;
    const targetBounds = target ? commentTargetAnchor(target, getCommentTargetNodeId(comment)) : null;
    if (!target || !targetBounds) return freeBounds();
    const offset = Math.max(0, Number(COMMENT_STYLE.badgeOffset) || 0);
    const cx = targetBounds.x + targetBounds.w + offset;
    const cy = targetBounds.y - offset;
    return {
      x: cx - radius,
      y: cy - radius,
      w: radius * 2,
      h: radius * 2,
      cx,
      cy,
      anchored: true
    };
  } finally {
    if (commentId) commentBoundsInProgress.delete(commentId);
  }
}

function commentGroupLayout(group) {
  const rowGap = 8;
  const rows = [];
  let offset = 0;
  for (const comment of group.comments) {
    const layout = commentWindowLayout(comment);
    const height = Math.max(18, layout.lines.length * layout.lineHeight);
    rows.push({
      comment,
      lines: layout.lines,
      lineHeight: layout.lineHeight,
      height,
      offset
    });
    offset += height + rowGap;
  }
  const contentHeight = rows.length ? offset - rowGap : 0;
  return {
    w: COMMENT_STYLE.width,
    h: COMMENT_STYLE.paddingY * 2 + COMMENT_STYLE.headerHeight + COMMENT_STYLE.headerGap + contentHeight,
    rows,
    contentHeight
  };
}

function getCommentGroupCardBounds(group) {
  if (!group || !group.comments.length) return null;
  const layout = commentGroupLayout(group);
  const badge = getCommentWindowBounds(group.comments[0]);
  const visible = boardVisibleWorldRect();
  const margin = visible ? 12 / state.view.scale : 0;
  const target = group.targetId ? getElement(group.targetId) : null;
  const targetBounds = target ? commentTargetAnchor(target, group.targetNodeId) || boundsOf(target) : null;
  const fitsRight = !visible || badge.x + layout.w <= visible.right - margin;
  const fitsLeft = !visible || badge.x + badge.w - layout.w >= visible.left + margin;
  const side = fitsRight || !fitsLeft ? 'right' : 'left';
  let x = side === 'right' ? badge.x : badge.x + badge.w - layout.w;

  const fitsDown = !visible || badge.y + layout.h <= visible.bottom - margin;
  const fitsUp = !visible || badge.y + badge.h - layout.h >= visible.top + margin;
  const vertical = fitsDown || !fitsUp ? 'down' : 'up';
  let y = vertical === 'down' ? badge.y : badge.y + badge.h - layout.h;

  if (visible) {
    x = clamp(x, visible.left + margin, Math.max(visible.left + margin, visible.right - margin - layout.w));
    y = clamp(y, visible.top + margin, Math.max(visible.top + margin, visible.bottom - margin - layout.h));
  }
  return {
    x,
    y,
    w: layout.w,
    h: layout.h,
    rows: layout.rows,
    anchored: Boolean(targetBounds),
    side,
    vertical,
    targetBounds,
    badge
  };
}

function getCommentCardBounds(comment) {
  return getCommentGroupCardBounds(getCommentGroupForComment(comment));
}

function getAttachTargetById(targetId, targetNodeId = null) {
  if (!targetId) return null;
  const element = getElement(targetId);
  if (element && ATTACHABLE_TYPES.has(element.type)) {
    let bounds = boundsOf(element);
    let nodeId = null;
    if (element.type === 'mindmap' && targetNodeId) {
      nodeId = findMindNode(element.tree, targetNodeId) ? targetNodeId : (element.tree?.id || null);
      if (nodeId) bounds = getMindNodeBounds(element, nodeId) || bounds;
    }
    return { id: element.id, type: 'element', element, nodeId, bounds };
  }
  const comment = getCommentById(targetId);
  if (comment) {
    return { id: comment.id, type: 'comment', comment, nodeId: null, bounds: getCommentWindowBounds(comment) };
  }
  return null;
}

function normalizeBoardData(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.elements)) return null;

  const base = createDefaultState();
  const used = new Set();
  const elements = [];

  for (const rawElement of raw.elements.slice(0, 3000)) {
    const element = normalizeElement(rawElement);
    if (!element) continue;
    if (used.has(element.id)) element.id = uid('el');
    element.locked = rawElement.locked === true;
    element.groupId = typeof rawElement.groupId === 'string' && rawElement.groupId.trim()
      ? rawElement.groupId.trim().slice(0, 80)
      : null;
    used.add(element.id);
    elements.push(element);
  }

  const byId = new Map(elements.map((element) => [element.id, element]));
  const comments = normalizeComments(raw.comments, byId);
  const commentIds = new Set(comments.map((comment) => comment.id));
  for (const element of elements) {
    if (element.type !== 'line') continue;
    const start = byId.get(element.startId);
    const end = byId.get(element.endId);
    if (!((start && ATTACHABLE_TYPES.has(start.type)) || commentIds.has(element.startId))) element.startId = null;
    if (!((end && ATTACHABLE_TYPES.has(end.type)) || commentIds.has(element.endId))) element.endId = null;
    if (!element.startId || !start || start.type !== 'mindmap' || !element.startNodeId || !findMindNode(start.tree, element.startNodeId)) {
      element.startNodeId = null;
    }
    if (!element.endId || !end || end.type !== 'mindmap' || !element.endNodeId || !findMindNode(end.tree, element.endNodeId)) {
      element.endNodeId = null;
    }
    if (element.startId && element.startId === element.endId) {
      element.endId = null;
      element.endNodeId = null;
    }
  }
  for (let index = elements.length - 1; index >= 0; index -= 1) {
    const element = elements[index];
    if (element.type === 'line' && (!element.startId || !element.endId)) elements.splice(index, 1);
  }
  const retainedIds = new Set(elements.map((element) => element.id));
  for (const comment of comments) {
    if (!comment.targetId || retainedIds.has(comment.targetId)) continue;
    comment.targetId = null;
    comment.targetNodeId = null;
    comment.offsetX = 0;
    comment.offsetY = 0;
  }
  for (const element of elements) {
    if (element.type !== 'text') continue;
    fitTextElementWidth(element);
    syncTextElement(element);
  }

  const view = raw.view && ['x', 'y', 'scale'].every((key) => Number.isFinite(Number(raw.view[key])))
    ? {
        x: Number(raw.view.x),
        y: Number(raw.view.y),
        scale: clamp(Number(raw.view.scale), 0.2, 3)
      }
    : base.view;

  return {
    version: 1,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.slice(0, 48) : base.title,
    background: ['dots', 'grid', 'plain'].includes(raw.background) ? raw.background : 'dots',
    backgroundColor: validColor(raw.backgroundColor, base.backgroundColor, false),
    elements,
    comments,
    view,
    tool: 'select',
    toolSettings: normalizeToolSettings(raw.toolSettings),
    selectedIds: [],
    activeMind: null,
    editing: null
  };
}

/* ---------- Text measuring ---------- */

function wrapText(text, maxWidth, fontSize, weight = 400, italic = false) {
  const ctx = getMeasureContext();
  ctx.font = fontString(fontSize, weight, italic);
  const limit = Math.max(16, maxWidth);
  const raw = String(text ?? '').replace(/\r\n?/g, '\n');
  if (raw === '') return [''];

  const paragraphs = raw.split('\n');
  const lines = [];
  const tokenPattern = /[A-Za-z0-9_@#$%&+\-*/().,;:!?'"`~=|\\[\]{}<>]+|\s+|./gu;

  for (const paragraph of paragraphs) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }
    const tokens = paragraph.match(tokenPattern) || [];
    let line = '';

    const flush = () => {
      lines.push(line.replace(/\s+$/u, ''));
      line = '';
    };

    for (let token of tokens) {
      if (!token) continue;

      if (/^\s+$/u.test(token)) {
        if (line !== '' && ctx.measureText(`${line} `).width <= limit) line += ' ';
        continue;
      }

      if (line !== '' && ctx.measureText(line + token).width > limit) flush();

      if (ctx.measureText(line + token).width <= limit) {
        line += token;
        continue;
      }

      for (const character of Array.from(token)) {
        if (line !== '' && ctx.measureText(line + character).width > limit) flush();
        line += character;
      }
    }

    lines.push(line.replace(/\s+$/u, ''));
  }

  return lines.length ? lines : [''];
}

function fitTextLines(text, maxWidth, fontSize, weight = 400, italic = false, maxLines = 1, lineHeightFactor = 1.35) {
  const lines = wrapText(text, maxWidth, fontSize, weight, italic);
  if (!Number.isFinite(maxLines) || maxLines < 1) return lines;
  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  const ctx = getMeasureContext();
  ctx.font = fontString(fontSize, weight, italic);
  const chars = Array.from(kept[maxLines - 1]);
  while (chars.length && ctx.measureText(`${chars.join('')}…`).width > maxWidth) {
    chars.pop();
  }
  kept[maxLines - 1] = `${chars.join('')}…`;
  return kept;
}

function fitSingleLine(text, maxWidth, fontSize, weight = 400, italic = false) {
  const ctx = getMeasureContext();
  ctx.font = fontString(fontSize, weight, italic);
  const normalized = String(text ?? '').replace(/\s+/gu, ' ').trim();
  if (!normalized) return '';
  if (ctx.measureText(normalized).width <= maxWidth) return normalized;
  const characters = Array.from(normalized);
  while (characters.length) {
    characters.pop();
    const candidate = `${characters.join('')}…`;
    if (ctx.measureText(candidate).width <= maxWidth) return candidate;
  }
  return '…';
}

function measureLineWidth(text, fontSize, weight = 400, italic = false) {
  const ctx = getMeasureContext();
  ctx.font = fontString(fontSize, weight, italic);
  return ctx.measureText(String(text ?? '')).width;
}

function getTextLines(element) {
  const key = JSON.stringify([
    element.text,
    element.w,
    element.style.fontSize,
    element.style.fontWeight,
    element.style.fontStyle
  ]);
  const cached = textLayoutCache.get(element);
  if (cached && cached.key === key) return cached.lines;
  const lines = wrapText(
    element.text || ' ',
    element.w,
    element.style.fontSize,
    element.style.fontWeight,
    element.style.fontStyle === 'italic'
  );
  textLayoutCache.set(element, { key, lines });
  return lines;
}

function syncTextElement(element) {
  const lines = getTextLines(element);
  const lineHeight = element.style.fontSize * (element.style.lineHeight || 1.5);
  element.h = Math.max(lineHeight + 4, lines.length * lineHeight + 4);
  return lines;
}

function fitTextElementWidth(element) {
  if (!element || element.type !== 'text') return;
  const lines = getTextLines(element);
  const maxWidth = lines.reduce(
    (width, line) =>
      Math.max(
        width,
        measureLineWidth(line, element.style.fontSize, element.style.fontWeight, element.style.fontStyle === 'italic')
      ),
    0
  );
  const nextWidth = Math.max(16, Math.ceil(maxWidth) + 4);
  if (nextWidth >= element.w) return;
  const oldWidth = element.w;
  element.w = nextWidth;
  if (element.style.textAlign === 'center') element.x += (oldWidth - nextWidth) / 2;
  else if (element.style.textAlign === 'right') element.x += oldWidth - nextWidth;
}

/* ---------- Shape helpers ---------- */

function shapeLabelBox(shape, x, y, w, h) {
  switch (shape) {
    case 'ellipse':
      return { x: x + w * 0.16, y: y + h * 0.18, w: Math.max(16, w * 0.68), h: Math.max(16, h * 0.64) };
    case 'triangle':
      return { x: x + w * 0.22, y: y + h * 0.36, w: Math.max(16, w * 0.56), h: Math.max(16, h * 0.52) };
    case 'star':
      return { x: x + w * 0.22, y: y + h * 0.35, w: Math.max(16, w * 0.56), h: Math.max(16, h * 0.52) };
    case 'arrow': {
      const head = Math.min(w * 0.4, h * 0.95);
      return { x: x + 12, y: y + 8, w: Math.max(20, w - head - 22), h: Math.max(16, h - 16) };
    }
    case 'terminal': {
      const inset = Math.min(28, w * 0.14);
      return { x: x + inset, y: y + 7, w: Math.max(20, w - inset * 2), h: Math.max(16, h - 14) };
    }
    case 'diamond':
    case 'decision':
      return { x: x + w * 0.19, y: y + h * 0.2, w: Math.max(20, w * 0.62), h: Math.max(16, h * 0.6) };
    case 'data': {
      const skew = Math.min(22, w * 0.13);
      return { x: x + skew, y: y + 5, w: Math.max(20, w - skew * 2), h: Math.max(16, h - 10) };
    }
    case 'document':
      return { x: x + 14, y: y + 6, w: Math.max(20, w - 28), h: Math.max(16, h - 28) };
    case 'database': {
      const ry = Math.min(14, h * 0.18);
      return {
        x: x + 12,
        y: y + Math.min(h * 0.42, ry * 1.8 + 5),
        w: Math.max(20, w - 24),
        h: Math.max(16, h - Math.min(h * 0.42, ry * 1.8 + 5) - 9)
      };
    }
    case 'manual': {
      const skew = Math.min(20, w * 0.14);
      return { x: x + skew, y: y + 6, w: Math.max(20, w - skew * 2), h: Math.max(16, h - 12) };
    }
    case 'preparation': {
      const point = Math.min(20, w * 0.14);
      return { x: x + point, y: y + 6, w: Math.max(20, w - point * 2), h: Math.max(16, h - 12) };
    }
    case 'connector':
      return { x: x + w * 0.16, y: y + h * 0.16, w: Math.max(16, w * 0.68), h: Math.max(16, h * 0.68) };
    case 'note': {
      const fold = Math.min(22, w * 0.22, h * 0.32);
      return { x: x + 13, y: y + 11, w: Math.max(20, w - 26 - fold * 0.25), h: Math.max(16, h - 22) };
    }
    default:
      return { x: x + 12, y: y + 8, w: Math.max(20, w - 24), h: Math.max(16, h - 16) };
  }
}

function shapeGeometryMarkup(shape, x, y, w, h, attrs = '') {
  const a = attrs;
  switch (shape) {
    case 'rect':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>`;
    case 'roundRect':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(18, w * 0.1, h * 0.24)}" ${a}/>`;
    case 'ellipse':
      return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" ${a}/>`;
    case 'diamond':
      return `<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" ${a}/>`;
    case 'triangle':
      return `<polygon points="${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}" ${a}/>`;
    case 'arrow': {
      const head = Math.min(w * 0.4, h * 0.95);
      const shaft = h * 0.42;
      const shaftTop = y + (h - shaft) / 2;
      const shaftBottom = y + (h + shaft) / 2;
      return `<polygon points="${x},${shaftTop} ${x + w - head},${shaftTop} ${x + w - head},${y} ${x + w},${y + h / 2} ${x + w - head},${y + h} ${x + w - head},${shaftBottom} ${x},${shaftBottom}" ${a}/>`;
    }
    case 'star': {
      const points = [];
      const inner = 0.44;
      for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const scale = index % 2 === 0 ? 1 : inner;
        points.push(`${x + w / 2 + Math.cos(angle) * (w / 2) * scale},${y + h / 2 + Math.sin(angle) * (h / 2) * scale}`);
      }
      return `<polygon points="${points.join(' ')}" ${a}/>`;
    }
    case 'terminal':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(h / 2, w / 2)}" ${a}/>`;
    case 'process':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(10, w * 0.07, h * 0.14)}" ${a}/>`;
    case 'decision':
      return `<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" ${a}/>`;
    case 'data': {
      const skew = Math.min(24, w * 0.14);
      return `<polygon points="${x + skew},${y} ${x + w},${y} ${x + w - skew},${y + h} ${x},${y + h}" ${a}/>`;
    }
    case 'document': {
      const wave = Math.min(16, h * 0.16);
      const d = `M ${x} ${y} H ${x + w} V ${y + h - wave} C ${x + w * 0.73} ${y + h + wave * 0.55}, ${x + w * 0.28} ${y + h - wave * 1.45}, ${x} ${y + h - wave} Z`;
      return `<path d="${d}" ${a}/>`;
    }
    case 'database': {
      const ry = Math.min(14, h * 0.18);
      const rx = w / 2;
      const d = `M ${x} ${y + ry} V ${y + h - ry} A ${rx} ${ry} 0 0 0 ${x + w} ${y + h - ry} V ${y + ry} Z`;
      return `<path d="${d}" ${a}/><ellipse cx="${x + w / 2}" cy="${y + ry}" rx="${rx}" ry="${ry}" ${a}/>`;
    }
    case 'manual': {
      const skew = Math.min(20, w * 0.14);
      return `<polygon points="${x + skew},${y} ${x + w - skew},${y} ${x + w},${y + h} ${x},${y + h}" ${a}/>`;
    }
    case 'preparation': {
      const point = Math.min(20, w * 0.14);
      return `<polygon points="${x + point},${y} ${x + w - point},${y} ${x + w},${y + h / 2} ${x + w - point},${y + h} ${x + point},${y + h} ${x},${y + h / 2}" ${a}/>`;
    }
    case 'connector':
      return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" ${a}/>`;
    case 'note': {
      const fold = Math.min(22, w * 0.22, h * 0.32);
      const d = `M ${x} ${y} H ${x + w - fold} L ${x + w} ${y + fold} V ${y + h} H ${x} Z`;
      const foldPath = `M ${x + w - fold} ${y} L ${x + w - fold} ${y + fold} L ${x + w} ${y + fold}`;
      return `<path d="${d}" ${a}/><path d="${foldPath}" fill="none" ${a.includes('stroke="none"') ? '' : `stroke="${(a.match(/stroke="([^"]*)"/) || [])[1] || '#475569'}"`} stroke-width="${(a.match(/stroke-width="([^"]*)"/) || [])[1] || 2}" stroke-linejoin="round"/>`;
    }
    default:
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" ${a}/>`;
  }
}

/* ---------- Mind map layout ---------- */

function mindNodeDims(node, depth, baseFontSize) {
  const fontSize = depth === 0 ? baseFontSize + 5 : depth === 1 ? baseFontSize : Math.max(10, baseFontSize - 1);
  const weight = depth === 0 ? 700 : depth === 1 ? 600 : 500;
  const maxContent = depth === 0 ? 214 : 184;
  const lines = wrapText(node.text || ' ', maxContent, fontSize, weight);
  const lineHeight = fontSize * 1.38;
  const maxLineWidth = Math.max(4, ...lines.map((line) => measureLineWidth(line, fontSize, weight)));
  const minWidth = depth === 0 ? 116 : 84;
  const maxWidth = depth === 0 ? 246 : 216;
  const width = clamp(maxLineWidth + 34, minWidth, maxWidth);
  const height = Math.max(depth === 0 ? 48 : 36, lines.length * lineHeight + (depth === 0 ? 20 : 16));
  return { fontSize, weight, lines, width, height, lineHeight };
}

function getMindLayout(map) {
  const key = JSON.stringify([map.tree, map.fontSize]);
  const cached = mindLayoutCache.get(map);
  if (cached && cached.key === key) return cached.layout;

  const H_GAP = 54;
  const V_GAP = 15;
  const dims = new Map();
  const subHeights = new Map();
  const nodes = [];
  const edges = [];
  const rects = new Map();

  function collect(node, depth) {
    dims.set(node.id, mindNodeDims(node, depth, map.fontSize));
    for (const child of node.children) collect(child, depth + 1);
  }

  function computeSubHeight(node) {
    const dim = dims.get(node.id);
    if (!node.children.length) {
      subHeights.set(node.id, dim.height);
      return dim.height;
    }
    let total = 0;
    node.children.forEach((child, index) => {
      total += computeSubHeight(child);
      if (index > 0) total += V_GAP;
    });
    const height = Math.max(dim.height, total);
    subHeights.set(node.id, height);
    return height;
  }

  collect(map.tree, 0);
  computeSubHeight(map.tree);

  const rootDim = dims.get(map.tree.id);
  const rootRect = {
    x: -rootDim.width / 2,
    y: -rootDim.height / 2,
    w: rootDim.width,
    h: rootDim.height,
    cx: 0,
    cy: 0
  };
  rects.set(map.tree.id, rootRect);
  nodes.push({
    id: map.tree.id,
    text: map.tree.text,
    depth: 0,
    side: null,
    parentId: null,
    ...rootDim,
    ...rootRect
  });

  function placeChildren(children, parentRect, parentId, depth, side, top) {
    let cursorY = top;
    for (const child of children) {
      const dim = dims.get(child.id);
      const subHeight = subHeights.get(child.id);
      const centerY = cursorY + subHeight / 2;
      const x = side === 'right' ? parentRect.x + parentRect.w + H_GAP : parentRect.x - H_GAP - dim.width;
      const rect = {
        x,
        y: centerY - dim.height / 2,
        w: dim.width,
        h: dim.height,
        cx: x + dim.width / 2,
        cy: centerY
      };
      rects.set(child.id, rect);
      nodes.push({
        id: child.id,
        text: child.text,
        depth,
        side,
        parentId,
        ...dim,
        ...rect
      });

      if (child.children.length) {
        let kidsTotal = 0;
        child.children.forEach((kid, index) => {
          kidsTotal += subHeights.get(kid.id);
          if (index > 0) kidsTotal += V_GAP;
        });
        placeChildren(child.children, rect, child.id, depth + 1, side, centerY - kidsTotal / 2);
      }
      cursorY += subHeight + V_GAP;
    }
  }

  for (const side of ['right', 'left']) {
    const branches = map.tree.children.filter((child) => (child.side === 'left' ? 'left' : 'right') === side);
    if (!branches.length) continue;
    let total = 0;
    branches.forEach((child, index) => {
      total += subHeights.get(child.id);
      if (index > 0) total += V_GAP;
    });
    placeChildren(branches, rootRect, map.tree.id, 1, side, -total / 2);
  }

  for (const node of nodes) {
    if (!node.parentId) continue;
    const parent = rects.get(node.parentId);
    if (!parent) continue;
    const right = node.side !== 'left';
    const sx = right ? parent.x + parent.w : parent.x;
    const sy = parent.cy;
    const ex = right ? node.x : node.x + node.w;
    const ey = node.cy;
    const bend = Math.max(28, Math.abs(ex - sx) * 0.5);
    const c1x = right ? sx + bend : sx - bend;
    const c2x = right ? ex - bend : ex + bend;
    edges.push({
      from: node.parentId,
      to: node.id,
      depth: node.depth,
      side: node.side,
      path: `M ${sx} ${sy} C ${c1x} ${sy}, ${c2x} ${ey}, ${ex} ${ey}`
    });
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x + node.w);
    maxY = Math.max(maxY, node.y + node.h);
  }
  if (!Number.isFinite(minX)) {
    minX = -60;
    minY = -24;
    maxX = 60;
    maxY = 24;
  }

  const layout = {
    nodes,
    edges,
    nodeById: new Map(nodes.map((node) => [node.id, node])),
    bounds: { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) }
  };
  mindLayoutCache.set(map, { key, layout });
  return layout;
}

function mindNodePaint(map, depth) {
  const theme = MIND_THEMES[map.theme] || MIND_THEMES[0];
  if (depth === 0) {
    return { fill: theme.accent, stroke: theme.accent, text: '#ffffff', weight: 700 };
  }
  if (depth === 1) {
    return { fill: theme.soft, stroke: theme.line, text: '#1f2937', weight: 600 };
  }
  return { fill: theme.pale, stroke: theme.line, text: '#1f2937', weight: 500 };
}

function findMindNode(tree, targetId) {
  let found = null;

  function walk(node, parent, depth, topBranch) {
    if (found) return;
    if (node.id === targetId) {
      found = {
        node,
        parent,
        depth,
        topBranch,
        index: parent ? parent.children.findIndex((child) => child.id === node.id) : -1
      };
      return;
    }
    for (const child of node.children) {
      walk(child, node, depth + 1, depth === 0 ? child : topBranch);
      if (found) return;
    }
  }

  walk(tree, null, 0, null);
  return found;
}

function countMindNodes(tree) {
  let total = 0;
  const walk = (node) => {
    total += 1;
    node.children.forEach(walk);
  };
  walk(tree);
  return total;
}

function mindBounds(map) {
  const layout = getMindLayout(map);
  return {
    x: map.x + layout.bounds.x,
    y: map.y + layout.bounds.y,
    w: layout.bounds.w,
    h: layout.bounds.h
  };
}

function getMindNodeBounds(map, nodeId) {
  if (!map || map.type !== 'mindmap' || !nodeId) return null;
  const node = getMindLayout(map).nodeById.get(nodeId);
  if (!node) return null;
  return {
    x: map.x + node.x,
    y: map.y + node.y,
    w: node.w,
    h: node.h,
    side: node.side === 'left' ? 'left' : 'right',
    nodeId: node.id
  };
}

function nearestMindNodeId(map, point) {
  if (!map || map.type !== 'mindmap' || !point) return null;
  let nearest = null;
  let nearestDistance = Infinity;
  for (const node of getMindLayout(map).nodes) {
    const left = map.x + node.x;
    const top = map.y + node.y;
    const right = left + node.w;
    const bottom = top + node.h;
    const dx = point.x < left ? left - point.x : point.x > right ? point.x - right : 0;
    const dy = point.y < top ? top - point.y : point.y > bottom ? point.y - bottom : 0;
    const distance = dx * dx + dy * dy;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = node;
    }
  }
  return nearest ? nearest.id : null;
}

function resolveMindCommentNodeId(map, nodeId, point) {
  if (!map || map.type !== 'mindmap') return null;
  if (nodeId && getMindLayout(map).nodeById.has(nodeId)) return nodeId;
  return nearestMindNodeId(map, point) || map.tree?.id || null;
}

/* ---------- Line geometry ---------- */

function rectCenter(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

function clipPointToRect(rect, toward) {
  const center = rectCenter(rect);
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  if (Math.abs(dx) < 0.0001 && Math.abs(dy) < 0.0001) return center;
  const tx = Math.abs(dx) < 0.0001 ? Infinity : rect.w / 2 / Math.abs(dx);
  const ty = Math.abs(dy) < 0.0001 ? Infinity : rect.h / 2 / Math.abs(dy);
  const t = Math.min(tx, ty);
  return { x: center.x + dx * t, y: center.y + dy * t };
}

function shapeRectOutlinePoints(x, y, w, h) {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h }
  ];
}

function shapeEllipseOutlinePoints(cx, cy, rx, ry, steps = 56) {
  const points = [];
  for (let index = 0; index < steps; index += 1) {
    const angle = (index / steps) * Math.PI * 2;
    points.push({ x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry });
  }
  return points;
}

function shapeRoundedRectOutlinePoints(x, y, w, h, radius, steps = 7) {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  if (r < 0.01) return shapeRectOutlinePoints(x, y, w, h);
  const points = [{ x: x + r, y }, { x: x + w - r, y }];
  const addArc = (cx, cy, start, end) => {
    for (let index = 0; index <= steps; index += 1) {
      const angle = start + (end - start) * (index / steps);
      points.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
  };
  addArc(x + w - r, y + r, -Math.PI / 2, 0);
  addArc(x + w - r, y + h - r, 0, Math.PI / 2);
  addArc(x + r, y + h - r, Math.PI / 2, Math.PI);
  addArc(x + r, y + r, Math.PI, Math.PI * 1.5);
  return points;
}

function shapeCubicOutlinePoints(start, control1, control2, end, steps = 14) {
  const points = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const mt = 1 - t;
    points.push({
      x: mt ** 3 * start.x + 3 * mt * mt * t * control1.x + 3 * mt * t * t * control2.x + t ** 3 * end.x,
      y: mt ** 3 * start.y + 3 * mt * mt * t * control1.y + 3 * mt * t * t * control2.y + t ** 3 * end.y
    });
  }
  return points;
}

function shapeOutlinePoints(element) {
  const x = element.x;
  const y = element.y;
  const w = element.w;
  const h = element.h;
  switch (element.shape) {
    case 'rect':
      return shapeRectOutlinePoints(x, y, w, h);
    case 'roundRect':
      return shapeRoundedRectOutlinePoints(x, y, w, h, Math.min(18, w * 0.1, h * 0.24));
    case 'process':
      return shapeRoundedRectOutlinePoints(x, y, w, h, Math.min(10, w * 0.07, h * 0.14));
    case 'terminal':
      return shapeRoundedRectOutlinePoints(x, y, w, h, Math.min(h / 2, w / 2));
    case 'ellipse':
    case 'connector':
      return shapeEllipseOutlinePoints(x + w / 2, y + h / 2, w / 2, h / 2);
    case 'diamond':
    case 'decision':
      return [
        { x: x + w / 2, y },
        { x: x + w, y: y + h / 2 },
        { x: x + w / 2, y: y + h },
        { x, y: y + h / 2 }
      ];
    case 'triangle':
      return [{ x: x + w / 2, y }, { x: x + w, y: y + h }, { x, y: y + h }];
    case 'arrow': {
      const head = Math.min(w * 0.4, h * 0.95);
      const shaft = h * 0.42;
      const shaftTop = y + (h - shaft) / 2;
      const shaftBottom = y + (h + shaft) / 2;
      return [
        { x, y: shaftTop },
        { x: x + w - head, y: shaftTop },
        { x: x + w - head, y },
        { x: x + w, y: y + h / 2 },
        { x: x + w - head, y: y + h },
        { x: x + w - head, y: shaftBottom },
        { x, y: shaftBottom }
      ];
    }
    case 'star': {
      const points = [];
      for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const scale = index % 2 === 0 ? 1 : 0.44;
        points.push({
          x: x + w / 2 + Math.cos(angle) * (w / 2) * scale,
          y: y + h / 2 + Math.sin(angle) * (h / 2) * scale
        });
      }
      return points;
    }
    case 'data': {
      const skew = Math.min(24, w * 0.14);
      return [{ x: x + skew, y }, { x: x + w, y }, { x: x + w - skew, y: y + h }, { x, y: y + h }];
    }
    case 'document': {
      const wave = Math.min(16, h * 0.16);
      const points = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h - wave }];
      points.push(...shapeCubicOutlinePoints(
        { x: x + w, y: y + h - wave },
        { x: x + w * 0.73, y: y + h + wave * 0.55 },
        { x: x + w * 0.28, y: y + h - wave * 1.45 },
        { x, y: y + h - wave },
        14
      ).slice(1));
      return points;
    }
    case 'database': {
      const ry = Math.min(14, h * 0.18);
      const rx = w / 2;
      const cx = x + w / 2;
      const points = [];
      for (let index = 0; index <= 14; index += 1) {
        const angle = Math.PI + (index / 14) * Math.PI;
        points.push({ x: cx + Math.cos(angle) * rx, y: y + ry + Math.sin(angle) * ry });
      }
      points.push({ x: x + w, y: y + h - ry });
      for (let index = 1; index <= 14; index += 1) {
        const angle = (index / 14) * Math.PI;
        points.push({ x: cx + Math.cos(angle) * rx, y: y + h - ry + Math.sin(angle) * ry });
      }
      return points;
    }
    case 'manual': {
      const skew = Math.min(20, w * 0.14);
      return [{ x: x + skew, y }, { x: x + w - skew, y }, { x: x + w, y: y + h }, { x, y: y + h }];
    }
    case 'preparation': {
      const point = Math.min(20, w * 0.14);
      return [
        { x: x + point, y },
        { x: x + w - point, y },
        { x: x + w, y: y + h / 2 },
        { x: x + w - point, y: y + h },
        { x: x + point, y: y + h },
        { x, y: y + h / 2 }
      ];
    }
    case 'note': {
      const fold = Math.min(22, w * 0.22, h * 0.32);
      return [
        { x, y },
        { x: x + w - fold, y },
        { x: x + w, y: y + fold },
        { x: x + w, y: y + h },
        { x, y: y + h }
      ];
    }
    default:
      return shapeRectOutlinePoints(x, y, w, h);
  }
}

function clipPointToShape(element, toward) {
  const bounds = boundsOf(element);
  const center = rectCenter(bounds);
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  if (Math.abs(dx) < 0.0001 && Math.abs(dy) < 0.0001) return center;
  const points = shapeOutlinePoints(element);
  if (!points.length) return clipPointToRect(bounds, toward);
  let nearest = null;
  let nearestT = Infinity;
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const sx = end.x - start.x;
    const sy = end.y - start.y;
    const denominator = dx * sy - dy * sx;
    if (Math.abs(denominator) < 1e-9) continue;
    const t = ((start.x - center.x) * sy - (start.y - center.y) * sx) / denominator;
    const u = ((start.x - center.x) * dy - (start.y - center.y) * dx) / denominator;
    if (t <= 1e-6 || u < -1e-6 || u > 1 + 1e-6 || t >= nearestT) continue;
    nearestT = t;
    nearest = { x: center.x + dx * t, y: center.y + dy * t };
  }
  return nearest || clipPointToRect(bounds, toward);
}

function clipPointToTarget(target, toward) {
  if (!target) return toward;
  if (target.type === 'element' && target.element.type === 'shape') {
    return clipPointToShape(target.element, toward);
  }
  return clipPointToRect(target.bounds, toward);
}

function boundsOf(element) {
  if (!element) return { x: 0, y: 0, w: 0, h: 0 };
  if (element.type === 'mindmap') return mindBounds(element);
  if (element.type === 'line') {
    const geometry = getLineGeometry(element);
    const xs = geometry.points.map((point) => point.x);
    const ys = geometry.points.map((point) => point.y);
    const pad = Math.max(4, element.style.strokeWidth * 1.5);
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    return {
      x: minX,
      y: minY,
      w: Math.max(1, Math.max(...xs) + pad - minX),
      h: Math.max(1, Math.max(...ys) + pad - minY)
    };
  }
  return { x: element.x, y: element.y, w: element.w, h: element.h };
}

function getLineEndpoints(line) {
  const startTarget = getAttachTargetById(line.startId, line.startNodeId);
  const endTarget = getAttachTargetById(line.endId, line.endNodeId);
  const freeStart = { x: line.x1, y: line.y1 };
  const freeEnd = { x: line.x2, y: line.y2 };

  if (!startTarget && !endTarget) return { start: freeStart, end: freeEnd };

  if (startTarget && endTarget) {
    const startBounds = startTarget.bounds;
    const endBounds = endTarget.bounds;
    const startCenter = rectCenter(startBounds);
    const endCenter = rectCenter(endBounds);
    return {
      start: clipPointToTarget(startTarget, endCenter),
      end: clipPointToTarget(endTarget, startCenter)
    };
  }

  if (startTarget) {
    const startBounds = startTarget.bounds;
    return {
      start: clipPointToTarget(startTarget, freeEnd),
      end: freeEnd
    };
  }

  const endBounds = endTarget.bounds;
  return {
    start: freeStart,
    end: clipPointToTarget(endTarget, freeStart)
  };
}

function lineTargetsOverlap(line) {
  if (!line || line.type !== 'line' || !line.startId || !line.endId) return false;
  const start = getAttachTargetById(line.startId, line.startNodeId);
  const end = getAttachTargetById(line.endId, line.endNodeId);
  if (!start || !end) return false;
  return boundsIntersect(start.bounds, end.bounds);
}

function mindmapNeedsWholeConnectionFrame(map) {
  if (!map || map.type !== 'mindmap') return false;
  const rootId = map.tree?.id || null;
  return state.elements.some((element) => {
    if (element.type !== 'line') return false;
    const startsWhole = element.startId === map.id && !element.startNodeId;
    const endsWhole = element.endId === map.id && (!element.endNodeId || element.endNodeId === rootId);
    return startsWhole || endsWhole;
  });
}

function vectorLength(vector) {
  return Math.hypot(vector.x, vector.y);
}

function normalizeVector(vector) {
  const length = vectorLength(vector);
  if (length < 0.0001) return { x: 1, y: 0 };
  return { x: vector.x / length, y: vector.y / length };
}

function getLineGeometry(line) {
  const { start, end } = getLineEndpoints(line);
  const routing = line.style.routing;
  let points;
  let path;
  let startVector;
  let endVector;

  if (routing === 'elbow') {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      const midX = start.x + dx / 2;
      points = [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
    } else {
      const midY = start.y + dy / 2;
      points = [start, { x: start.x, y: midY }, { x: end.x, y: midY }, end];
    }
    points = points.filter((point, index) => {
      if (index === 0) return true;
      const previous = points[index - 1];
      return Math.hypot(point.x - previous.x, point.y - previous.y) > 0.01;
    });
    if (points.length < 2) points = [start, end];
    path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
    startVector = { x: points[1].x - points[0].x, y: points[1].y - points[0].y };
    const beforeEnd = points[points.length - 2];
    endVector = { x: points[points.length - 1].x - beforeEnd.x, y: points[points.length - 1].y - beforeEnd.y };
  } else if (routing === 'curve') {
    const dx = end.x - start.x;
    const c1 = { x: start.x + dx * 0.5, y: start.y };
    const c2 = { x: end.x - dx * 0.5, y: end.y };
    points = [start, end];
    path = `M ${start.x} ${start.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`;
    startVector = { x: c1.x - start.x, y: c1.y - start.y };
    endVector = { x: end.x - c2.x, y: end.y - c2.y };
  } else {
    points = [start, end];
    path = `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
    startVector = { x: end.x - start.x, y: end.y - start.y };
    endVector = { x: end.x - start.x, y: end.y - start.y };
  }

  return { start, end, points, path, startVector, endVector, routing };
}

function arrowHeadPoints(tip, direction, outward, size) {
  const dir = normalizeVector(outward ? { x: -direction.x, y: -direction.y } : direction);
  const normal = { x: -dir.y, y: dir.x };
  const base = {
    x: tip.x - dir.x * size,
    y: tip.y - dir.y * size
  };
  const half = size * 0.48;
  return `${tip.x},${tip.y} ${base.x + normal.x * half},${base.y + normal.y * half} ${base.x - normal.x * half},${base.y - normal.y * half}`;
}

/* ---------- Bounds ---------- */

function unionBounds(list) {
  const valid = list.filter(Boolean);
  if (!valid.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const bounds of valid) {
    minX = Math.min(minX, bounds.x);
    minY = Math.min(minY, bounds.y);
    maxX = Math.max(maxX, bounds.x + bounds.w);
    maxY = Math.max(maxY, bounds.y + bounds.h);
  }
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

function selectionBounds(elements = getSelectedElements()) {
  return unionBounds(elements.map(boundsOf));
}

function contentBounds(elements = state.elements) {
  return unionBounds(elements.map(boundsOf));
}

function boundsIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function pointInBounds(point, bounds) {
  return point.x >= bounds.x && point.x <= bounds.x + bounds.w && point.y >= bounds.y && point.y <= bounds.y + bounds.h;
}

/* ---------- Coordinate conversion ---------- */

function boardRect() {
  return app.svg ? app.svg.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
}

function boardVisibleWorldRect() {
  if (!app.svg || !state || !state.view) return null;
  const rect = boardRect();
  if (!rect.width || !rect.height) return null;
  const scale = state.view.scale;
  return {
    left: -state.view.x / scale,
    top: -state.view.y / scale,
    right: (rect.width - state.view.x) / scale,
    bottom: (rect.height - state.view.y) / scale
  };
}

function screenToWorld(clientX, clientY) {
  const rect = boardRect();
  return {
    x: (clientX - rect.left - state.view.x) / state.view.scale,
    y: (clientY - rect.top - state.view.y) / state.view.scale
  };
}

function worldToLocal(worldX, worldY) {
  return {
    x: worldX * state.view.scale + state.view.x,
    y: worldY * state.view.scale + state.view.y
  };
}

function localToWorld(localX, localY) {
  return {
    x: (localX - state.view.x) / state.view.scale,
    y: (localY - state.view.y) / state.view.scale
  };
}

function worldRectToLocal(bounds) {
  const topLeft = worldToLocal(bounds.x, bounds.y);
  return {
    x: topLeft.x,
    y: topLeft.y,
    w: bounds.w * state.view.scale,
    h: bounds.h * state.view.scale
  };
}

function revealWorldRect(bounds, options = {}) {
  if (!bounds || !app.svg) return false;
  const viewWidth = app.svg.clientWidth || 0;
  const viewHeight = app.svg.clientHeight || 0;
  if (!viewWidth || !viewHeight) return false;

  const marginLeft = options.left ?? 0;
  const marginRight = options.right ?? 0;
  const marginTop = options.top ?? 0;
  const marginBottom = options.bottom ?? 0;
  const left = bounds.x * state.view.scale + state.view.x;
  const top = bounds.y * state.view.scale + state.view.y;
  const right = left + bounds.w * state.view.scale;
  const bottom = top + bounds.h * state.view.scale;

  let dx = 0;
  let dy = 0;
  if (right > viewWidth - marginRight) dx = viewWidth - marginRight - right;
  if (left + dx < marginLeft) dx += marginLeft - (left + dx);
  if (bottom > viewHeight - marginBottom) dy = viewHeight - marginBottom - bottom;
  if (top + dy < marginTop) dy += marginTop - (top + dy);
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return false;

  state.view.x += dx;
  state.view.y += dy;
  applyViewport();
  scheduleSave();
  return true;
}

/* ---------- History & persistence ---------- */

function boardSnapshot() {
  return {
    title: state.title,
    background: state.background,
    backgroundColor: state.backgroundColor,
    elements: deepClone(state.elements),
    comments: deepClone(state.comments || [])
  };
}

function snapshotString(snapshot) {
  return JSON.stringify(snapshot);
}

function resetHistory() {
  history = [boardSnapshot()];
  historyIndex = 0;
  updateHistoryButtons();
}

function pushHistory({ save = true } = {}) {
  const snapshot = boardSnapshot();
  const current = history[historyIndex];
  if (current && snapshotString(current) === snapshotString(snapshot)) {
    if (save) scheduleSave();
    return false;
  }
  history = history.slice(0, historyIndex + 1);
  history.push(snapshot);
  if (history.length > 100) history.shift();
  historyIndex = history.length - 1;
  updateHistoryButtons();
  if (save) scheduleSave();
  return true;
}

function applySnapshot(snapshot) {
  if (!snapshot) return;
  state.title = snapshot.title;
  state.background = snapshot.background;
  state.backgroundColor = validColor(snapshot.backgroundColor, CANVAS_BG_DEFAULT, false);
  state.elements = deepClone(snapshot.elements);
  state.comments = deepClone(snapshot.comments || []);
  state.selectedIds = [];
  state.activeMind = null;
  state.editing = null;
  if (typeof closeInlineEditor === 'function') closeInlineEditor(false);
  renderAll();
  syncBoardChrome();
  renderInspector();
}

function undo() {
  if (state.editing) finishEditing(true);
  if (historyIndex <= 0) return false;
  historyIndex -= 1;
  applySnapshot(history[historyIndex]);
  scheduleSave();
  return true;
}

function redo() {
  if (state.editing) finishEditing(true);
  if (historyIndex >= history.length - 1) return false;
  historyIndex += 1;
  applySnapshot(history[historyIndex]);
  scheduleSave();
  return true;
}

function serializeBoard() {
  return {
    app: APP_NAME,
    version: 1,
    title: state.title,
    background: state.background,
    backgroundColor: state.backgroundColor,
    elements: deepClone(state.elements),
    comments: deepClone(state.comments || []),
    view: { ...state.view },
    toolSettings: deepClone(state.toolSettings),
    savedAt: new Date().toISOString()
  };
}

function setSaveStatus(mode, text) {
  const element = document.getElementById('save-status');
  if (!element) return;
  element.classList.toggle('saving', mode === 'saving');
  element.classList.toggle('error', mode === 'error');
  const label = element.querySelector('span');
  if (label) label.textContent = text || (mode === 'saving' ? '保存中…' : mode === 'error' ? '保存失败' : '已保存');
}

function normalizeUserIndex(raw) {
  const users = [];
  const usedIds = new Set();
  const rawUsers = raw && Array.isArray(raw.users) ? raw.users.slice(0, 50) : [];
  for (const item of rawUsers) {
    if (!item || typeof item !== 'object') continue;
    let id = typeof item.id === 'string' && item.id ? item.id : uid('user');
    if (usedIds.has(id)) id = uid('user');
    const name = typeof item.name === 'string'
      ? item.name.replace(/\s+/gu, ' ').trim().slice(0, 24)
      : '';
    if (!name) continue;
    usedIds.add(id);
    users.push({
      id,
      name,
      createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : new Date().toISOString()
    });
  }
  const activeUserId = users.some((user) => user.id === raw?.activeUserId)
    ? raw.activeUserId
    : users[0]?.id || null;
  return {
    version: 1,
    activeUserId,
    users,
    legacyMigrated: Boolean(raw?.legacyMigrated)
  };
}

function readUserIndex() {
  try {
    const raw = localStorage.getItem(USER_INDEX_KEY);
    return raw ? normalizeUserIndex(JSON.parse(raw)) : normalizeUserIndex(null);
  } catch (error) {
    console.warn('读取本地用户失败：', error);
    return normalizeUserIndex(null);
  }
}

function writeUserIndex() {
  localStorage.setItem(USER_INDEX_KEY, JSON.stringify(userIndex));
}

function activeUserProfile() {
  return userIndex.users.find((user) => user.id === userIndex.activeUserId) || null;
}

function userStorageKey(userId, suffix) {
  if (!userId || !suffix) return null;
  return `${USER_STORAGE_PREFIX}${userId}:${suffix}`;
}

function workspaceStorageKey(userId = userIndex.activeUserId) {
  return userStorageKey(userId, 'workspace:v1');
}

function boardStorageKey(boardId, userId = userIndex.activeUserId) {
  return userStorageKey(userId, `board:${boardId}`);
}

function readLegacyWorkspaceIndex() {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    return raw ? normalizeWorkspaceIndex(JSON.parse(raw)) : null;
  } catch (error) {
    return null;
  }
}

function hasLegacyUserData() {
  try {
    return Boolean(localStorage.getItem(WORKSPACE_KEY) || localStorage.getItem(STORAGE_KEY));
  } catch (error) {
    return false;
  }
}

function migrateLegacyDataToUser(userId) {
  if (!userId) return false;
  const legacyWorkspace = readLegacyWorkspaceIndex();
  if (legacyWorkspace) {
    for (const boardId of Object.keys(legacyWorkspace.boards || {})) {
      try {
        const raw = localStorage.getItem(`${BOARD_STORAGE_PREFIX}${boardId}`);
        if (raw) localStorage.setItem(boardStorageKey(boardId, userId), raw);
      } catch (error) {
        /* keep copying other boards */
      }
    }
    try {
      localStorage.setItem(workspaceStorageKey(userId), JSON.stringify(legacyWorkspace));
    } catch (error) {
      return false;
    }
    return true;
  }
  const legacyBoard = readSavedBoard();
  if (!legacyBoard) return false;
  const boardId = uid('board');
  const savedAt = new Date().toISOString();
  const payload = {
    ...legacyBoard,
    id: boardId,
    savedAt,
    updatedAt: savedAt
  };
  try {
    localStorage.setItem(boardStorageKey(boardId, userId), JSON.stringify(payload));
    localStorage.setItem(workspaceStorageKey(userId), JSON.stringify({
      version: 1,
      activeId: boardId,
      openIds: [boardId],
      boards: {
        [boardId]: {
          id: boardId,
          title: payload.title || '未命名白板',
          updatedAt: savedAt,
          elementCount: payload.elements.length,
          commentCount: Array.isArray(payload.comments) ? payload.comments.length : 0
        }
      }
    }));
    return true;
  } catch (error) {
    return false;
  }
}

function saveNow() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    if (!workspaceIndex || !workspaceIndex.activeId) throw new Error('no active board');
    if (!userIndex.activeUserId) throw new Error('no active user');
    const boardId = workspaceIndex.activeId;
    const payload = serializeBoard();
    payload.id = boardId;
    payload.updatedAt = payload.savedAt;
    const storageKey = boardStorageKey(boardId);
    if (!storageKey) throw new Error('no user storage');
    localStorage.setItem(storageKey, JSON.stringify(payload));
    workspaceIndex.boards[boardId] = {
      id: boardId,
      title: payload.title || '未命名白板',
      updatedAt: payload.updatedAt,
      elementCount: payload.elements.length,
      commentCount: payload.comments.length
    };
    if (!workspaceIndex.openIds.includes(boardId)) workspaceIndex.openIds.push(boardId);
    writeWorkspaceIndex();
    setSaveStatus('saved');
    return true;
  } catch (error) {
    console.warn('保存白板失败：', error);
    setSaveStatus('error');
    return false;
  }
}

function scheduleSave() {
  setSaveStatus('saving');
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveNow();
  }, 380);
}

function readSavedBoard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeBoardData(JSON.parse(raw));
  } catch (error) {
    console.warn('读取本地白板失败：', error);
    return null;
  }
}

function normalizeWorkspaceIndex(raw) {
  if (!raw || typeof raw !== 'object' || !raw.boards || typeof raw.boards !== 'object') return null;
  const boards = {};
  for (const [id, meta] of Object.entries(raw.boards)) {
    if (typeof id !== 'string' || !id || !meta || typeof meta !== 'object') continue;
    const title = typeof meta.title === 'string' && meta.title.trim()
      ? meta.title.trim().slice(0, 48)
      : '未命名白板';
    boards[id] = {
      id,
      title,
      updatedAt: typeof meta.updatedAt === 'string' ? meta.updatedAt : '',
      elementCount: num(meta.elementCount, 0, 0, 1000000),
      commentCount: num(meta.commentCount, 0, 0, 1000000)
    };
  }
  const ids = Object.keys(boards);
  if (!ids.length) return null;
  const openIds = Array.isArray(raw.openIds)
    ? [...new Set(raw.openIds.filter((id) => typeof id === 'string' && boards[id]))]
    : [];
  let activeId = typeof raw.activeId === 'string' && boards[raw.activeId] ? raw.activeId : openIds[0] || ids[0];
  if (!openIds.includes(activeId)) openIds.push(activeId);
  return { version: 1, activeId, openIds, boards };
}

function readWorkspaceIndexForUser(userId) {
  try {
    const storageKey = workspaceStorageKey(userId);
    if (!storageKey) return null;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    return normalizeWorkspaceIndex(JSON.parse(raw));
  } catch (error) {
    console.warn('读取画布列表失败：', error);
    return null;
  }
}

function readWorkspaceIndex() {
  return readWorkspaceIndexForUser(userIndex.activeUserId);
}

function writeWorkspaceIndex() {
  const storageKey = workspaceStorageKey();
  if (!storageKey) return false;
  localStorage.setItem(storageKey, JSON.stringify({
    version: 1,
    activeId: workspaceIndex.activeId,
    openIds: workspaceIndex.openIds,
    boards: workspaceIndex.boards
  }));
  return true;
}

function readBoardData(boardId) {
  if (!boardId) return null;
  try {
    const storageKey = boardStorageKey(boardId);
    if (!storageKey) return null;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    return normalizeBoardData(JSON.parse(raw));
  } catch (error) {
    console.warn('读取画布失败：', error);
    return null;
  }
}
