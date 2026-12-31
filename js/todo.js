'use strict';

/* ==========================================================================
   墨板 · 待办卡片的数据规范化与自动排版
   ========================================================================== */

const TODO_DEFAULT_WIDTH = 320;
const TODO_MIN_WIDTH = 220;
const TODO_MAX_WIDTH = 800;
const TODO_STYLE = {
  paddingX: 16,
  paddingTop: 14,
  paddingBottom: 14,
  headerHeight: 24,
  headerGap: 6,
  dividerGap: 8,
  itemGap: 4,
  itemPaddingY: 6,
  checkboxSize: 18,
  checkboxGap: 10,
  fontSize: 15,
  lineHeightFactor: 1.45,
  titleSize: 15,
  progressSize: 11,
  radius: 12,
  background: '#ffffff',
  border: '#d7dfec',
  divider: '#e5eaf3',
  accent: '#4f46e5',
  text: '#1f2937',
  muted: '#64748b',
  doneText: '#8791a3',
  checkboxBorder: '#b8c2d2',
  emptyText: '#8791a3'
};

const todoLayoutCache = new WeakMap();

function normalizeTodoItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const usedIds = new Set();
  const items = [];
  for (const raw of rawItems.slice(0, 100)) {
    if (!raw || typeof raw !== 'object') continue;
    const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 240) : '';
    if (!text) continue;
    let id = typeof raw.id === 'string' && raw.id ? raw.id : uid('ti');
    if (usedIds.has(id)) id = uid('ti');
    usedIds.add(id);
    items.push({
      id,
      text,
      done: raw.done === true || raw.done === 'true'
    });
  }
  return items;
}

function parseTodoLines(text) {
  const source = String(text ?? '').replace(/\r\n?/g, '\n');
  const items = [];
  for (const line of source.split('\n')) {
    let value = line.trim();
    if (!value) continue;
    let done = false;
    value = value.replace(/^[-*+]\s+/, '');
    const marker = value.match(/^\[([ xX])\]\s*(.*)$/);
    if (marker) {
      done = marker[1].toLowerCase() === 'x';
      value = marker[2].trim();
    }
    if (!value) continue;
    items.push({ text: value.slice(0, 240), done });
    if (items.length >= 100) break;
  }
  return items;
}

function getTodoLayout(element) {
  const width = Math.max(TODO_MIN_WIDTH, Number(element.w) || TODO_DEFAULT_WIDTH);
  const title = typeof element.title === 'string' && element.title.trim() ? element.title.trim() : '待办清单';
  const items = Array.isArray(element.items) ? element.items : [];
  const key = JSON.stringify([width, title, items]);
  const cached = todoLayoutCache.get(element);
  if (cached && cached.key === key) return cached.layout;

  const total = items.length;
  const done = items.filter((item) => item.done).length;
  const progressText = `${done}/${total}`;
  const progressWidth = measureLineWidth(progressText, TODO_STYLE.progressSize, 500);
  const titleX = TODO_STYLE.paddingX + 24;
  const progressX = width - TODO_STYLE.paddingX - progressWidth;
  const titleWidth = Math.max(30, progressX - 10 - titleX);
  const titleText = fitSingleLine(title, titleWidth, TODO_STYLE.titleSize, 700);
  const headerCenterY = TODO_STYLE.paddingTop + TODO_STYLE.headerHeight / 2;
  const dividerY = TODO_STYLE.paddingTop + TODO_STYLE.headerHeight + TODO_STYLE.headerGap;
  const itemsTop = dividerY + TODO_STYLE.dividerGap;
  const lineHeight = TODO_STYLE.fontSize * TODO_STYLE.lineHeightFactor;
  const textX = TODO_STYLE.paddingX + TODO_STYLE.checkboxSize + TODO_STYLE.checkboxGap;
  const textWidth = Math.max(40, width - textX - TODO_STYLE.paddingX);
  const itemLayouts = [];
  let cursorY = itemsTop;

  for (const item of items) {
    const lines = wrapText(item.text || ' ', textWidth, TODO_STYLE.fontSize, 400);
    const rowHeight = lines.length * lineHeight + TODO_STYLE.itemPaddingY * 2;
    itemLayouts.push({
      id: item.id,
      text: item.text,
      done: Boolean(item.done),
      lines,
      rowTop: cursorY,
      rowHeight,
      lineHeight,
      checkboxX: TODO_STYLE.paddingX,
      checkboxY: cursorY + TODO_STYLE.itemPaddingY + (lineHeight - TODO_STYLE.checkboxSize) / 2,
      firstLineY: cursorY + TODO_STYLE.itemPaddingY + lineHeight / 2,
      textX
    });
    cursorY += rowHeight + TODO_STYLE.itemGap;
  }

  const contentHeight = itemLayouts.length
    ? cursorY - TODO_STYLE.itemGap + TODO_STYLE.paddingBottom
    : itemsTop + lineHeight + TODO_STYLE.paddingBottom;
  const layout = {
    width,
    height: Math.ceil(contentHeight),
    title: titleText,
    progressText,
    progressX,
    headerCenterY,
    dividerY,
    itemsTop,
    lineHeight,
    textX,
    items: itemLayouts,
    emptyY: itemsTop + lineHeight / 2
  };
  todoLayoutCache.set(element, { key, layout });
  return layout;
}

function syncTodoElement(element) {
  element.h = getTodoLayout(element).height;
  return element;
}
