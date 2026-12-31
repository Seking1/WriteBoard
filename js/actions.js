'use strict';

/* ==========================================================================
   墨板 · 操作：选择、编辑、历史与结构变化
   ========================================================================== */

const STYLE_SUPPORT = {
  fill: new Set(['shape', 'table']),
  stroke: new Set(['shape', 'line', 'ink', 'table']),
  strokeWidth: new Set(['shape', 'line', 'ink', 'table']),
  fontSize: new Set(['shape', 'text', 'table']),
  textColor: new Set(['shape', 'text', 'table']),
  headerFill: new Set(['table']),
  header: new Set(['table']),
  routing: new Set(['line']),
  startArrow: new Set(['line']),
  endArrow: new Set(['line']),
  dashed: new Set(['line']),
  textAlign: new Set(['text']),
  fontWeight: new Set(['text']),
  fontStyle: new Set(['text'])
};

/* ---------- Selection helpers ---------- */

function sanitizeSelection() {
  const existing = new Set(state.elements.map((element) => element.id));
  state.selectedIds = state.selectedIds.filter((id) => existing.has(id));
  if (state.activeMind) {
    const map = getElement(state.activeMind.mapId);
    if (!map || map.type !== 'mindmap' || !findMindNode(map.tree, state.activeMind.nodeId)) {
      state.activeMind = null;
    }
  }
}

function clearSelection() {
  state.selectedIds = [];
  state.activeMind = null;
}

function selectAll() {
  state.selectedIds = state.elements.map((element) => element.id);
  state.activeMind = null;
  renderOverlay();
  renderInspector();
}

function removeElementsDeep(ids) {
  const remove = new Set(ids);
  let grew = true;
  while (grew) {
    grew = false;
    for (const element of state.elements) {
      if (element.type !== 'line' || remove.has(element.id)) continue;
      if ((element.startId && remove.has(element.startId)) || (element.endId && remove.has(element.endId))) {
        remove.add(element.id);
        grew = true;
      }
    }
  }
  if (Array.isArray(state.comments)) {
    const detached = state.comments.filter((comment) => comment.targetId && remove.has(comment.targetId));
    const detachedBounds = new Map(detached.map((comment) => [comment.id, getCommentWindowBounds(comment)]));
    for (const comment of detached) {
      const bounds = detachedBounds.get(comment.id);
      if (bounds) {
        comment.x = bounds.x + bounds.w / 2;
        comment.y = bounds.y + bounds.h / 2;
      }
      comment.targetId = null;
      comment.targetNodeId = null;
      comment.offsetX = 0;
      comment.offsetY = 0;
    }
  }
  state.elements = state.elements.filter((element) => !remove.has(element.id));
}

/* ---------- Creation / editing helpers ---------- */

function createShapeElement(shapeId, x, y, w, h) {
  const shape = SHAPE_DEFS[shapeId] ? shapeId : 'process';
  const settings = state.toolSettings.shape;
  return {
    id: uid('el'),
    type: 'shape',
    shape,
    x,
    y,
    w,
    h,
    text: '',
    style: {
      fill: SHAPE_DEFS[shape].fill,
      stroke: settings.stroke,
      strokeWidth: settings.strokeWidth,
      fontSize: settings.fontSize,
      textColor: '#1f2937'
    }
  };
}

function createTextElement(x, y, w = 240, h = 34) {
  const settings = state.toolSettings.text;
  const element = {
    id: uid('el'),
    type: 'text',
    x,
    y,
    w,
    h,
    text: '',
    style: {
      textColor: settings.textColor,
      fontSize: settings.fontSize,
      fontWeight: settings.fontWeight,
      fontStyle: settings.fontStyle,
      textAlign: settings.textAlign,
      lineHeight: 1.5
    }
  };
  const lines = wrapText(' ', w, settings.fontSize, settings.fontWeight, settings.fontStyle === 'italic');
  element.h = Math.max(settings.fontSize * 1.5 + 4, lines.length * settings.fontSize * 1.5 + 4);
  return element;
}

function createTableElement(x, y, w = 480, h = 180, rowCount = 3, colCount = 3) {
  const settings = state.toolSettings.table;
  const rows = clamp(Math.round(Number(rowCount) || 3), 1, 80);
  const cols = clamp(Math.round(Number(colCount) || 3), 1, 20);
  return {
    id: uid('el'),
    type: 'table',
    x,
    y,
    w,
    h,
    rows,
    cols,
    cells: Array.from({ length: rows }, () => Array.from({ length: cols }, () => '')),
    style: {
      fill: '#ffffff',
      stroke: settings.stroke,
      strokeWidth: settings.strokeWidth,
      headerFill: '#f8fafc',
      fontSize: settings.fontSize,
      textColor: '#1f2937',
      header: settings.header
    }
  };
}

function createMindNode(text = '新主题') {
  return { id: uid('n'), text, side: null, children: [] };
}

function createMindmapElement(x, y) {
  const settings = state.toolSettings.mindmap;
  const root = createMindNode('中心主题');
  const branchOne = createMindNode('分支主题 1');
  const branchTwo = createMindNode('分支主题 2');
  const branchThree = createMindNode('分支主题 3');
  branchOne.side = 'right';
  branchTwo.side = 'left';
  branchThree.side = 'right';
  root.children.push(branchOne, branchTwo, branchThree);
  return {
    id: uid('el'),
    type: 'mindmap',
    x,
    y,
    theme: settings.theme,
    fontSize: settings.fontSize,
    tree: root
  };
}

function createLineElement(start, end, options = {}) {
  const settings = state.toolSettings.line;
  return {
    id: uid('el'),
    type: 'line',
    x1: options.x1 ?? start.x,
    y1: options.y1 ?? start.y,
    x2: options.x2 ?? end.x,
    y2: options.y2 ?? end.y,
    startId: options.startId || null,
    endId: options.endId || null,
    startNodeId: options.startNodeId || null,
    endNodeId: options.endNodeId || null,
    style: {
      stroke: settings.stroke,
      strokeWidth: settings.strokeWidth,
      routing: settings.routing,
      startArrow: settings.startArrow,
      endArrow: settings.endArrow,
      dashed: settings.dashed
    }
  };
}

function createFileLinkElement(url, label, center) {
  const width = FILE_LINK_DEFAULT_SIZE.width;
  const height = FILE_LINK_DEFAULT_SIZE.height;
  return {
    id: uid('el'),
    type: 'filelink',
    x: center.x - width / 2,
    y: center.y - height / 2,
    w: width,
    h: height,
    url,
    label: label || fileLinkDefaultLabel(url)
  };
}

function createMarkdownElement(source, x, y, w = MARKDOWN_DEFAULT_WIDTH) {
  const element = {
    id: uid('el'),
    type: 'markdown',
    x,
    y,
    w: clamp(w, MARKDOWN_MIN_WIDTH, MARKDOWN_MAX_WIDTH),
    h: 1,
    source: String(source ?? '').replace(/\r\n?/g, '\n')
  };
  syncMarkdownElement(element);
  return element;
}

function createTodoElement(title, items, center) {
  const width = TODO_DEFAULT_WIDTH;
  const element = {
    id: uid('el'),
    type: 'todo',
    x: 0,
    y: 0,
    w: width,
    h: 1,
    title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : '待办清单',
    items: normalizeTodoItems(items)
  };
  syncTodoElement(element);
  element.x = center.x - element.w / 2;
  element.y = center.y - element.h / 2;
  return element;
}

function toggleTodoItem(todoId, itemId) {
  const element = getElement(todoId);
  if (!element || element.type !== 'todo') return;
  const item = element.items.find((entry) => entry.id === itemId);
  if (!item) return;
  item.done = !item.done;
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

/* ---------- Inline editing ---------- */

function closeInlineEditor() {
  if (app.editorToggle) {
    app.editorToggle.remove();
    app.editorToggle = null;
  }
  if (app.editor) {
    const editor = app.editor;
    app.editor = null;
    editor.remove();
  }
}

function editorClientRectFromWorld(x, y, w, h) {
  const svgRect = boardRect();
  const local = worldRectToLocal({ x, y, w, h });
  return {
    left: svgRect.left + local.x,
    top: svgRect.top + local.y,
    width: local.w,
    height: local.h
  };
}

function applyEditorBox(editor, rect) {
  editor.style.left = `${rect.left}px`;
  editor.style.top = `${rect.top}px`;
  editor.style.width = `${Math.max(24, rect.width)}px`;
  editor.style.height = `${Math.max(20, rect.height)}px`;
}

function beginEditing({ elementId, kind, nodeId = null, row = null, col = null, before = null }) {
  if (state.editing) finishEditing(true);

  const element = getElement(elementId);
  if (!element) return;

  state.selectedIds = [elementId];
  state.activeMind = kind === 'mind' ? { mapId: elementId, nodeId } : null;
  state.editing = {
    kind,
    elementId,
    nodeId,
    row,
    col,
    before: before ?? JSON.stringify(state.elements)
  };

  renderAll();
  renderInspector();
  openInlineEditor();
}

function openInlineEditor() {
  const editing = state.editing;
  if (!editing) return;
  const element = getElement(editing.elementId);
  if (!element) {
    state.editing = null;
    return;
  }

  closeInlineEditor();

  const scale = Math.max(0.2, state.view.scale);
  const svgRect = boardRect();
  const editor = document.createElement('textarea');
  editor.className = 'inline-editor';
  editor.spellcheck = false;
  editor.autocomplete = 'off';
  editor.setAttribute('autocapitalize', 'off');
  editor.setAttribute('aria-label', '编辑内容');
  editor.style.fontFamily = FONT_FAMILY;
  editor.style.boxSizing = 'border-box';
  editor.rows = 1;

  let minHeight = 24;
  let autoGrow = false;
  let textLineHeight = 0;
  let textPaddingTop = 0;

  if (editing.kind === 'text') {
    const style = element.style;
    const fontSize = style.fontSize * scale;
    const lineHeight = style.fontSize * 1.5 * scale;
    const client = editorClientRectFromWorld(element.x, element.y, element.w, element.h);
    const oneLineHeight = Math.max(lineHeight + 2 * scale, 24);
    minHeight = oneLineHeight;
    applyEditorBox(editor, { ...client, height: Math.max(oneLineHeight, element.text ? client.height : 0) });
    editor.value = element.text || '';
    editor.placeholder = '输入文字…';
    editor.style.fontSize = `${fontSize}px`;
    editor.style.lineHeight = `${lineHeight}px`;
    editor.style.fontWeight = String(style.fontWeight);
    editor.style.fontStyle = style.fontStyle;
    editor.style.color = style.textColor;
    editor.style.textAlign = style.textAlign;
    textPaddingTop = 2 * scale;
    textLineHeight = lineHeight;
    editor.style.padding = `${textPaddingTop}px 0 0 0`;
    editor.style.borderRadius = '7px';
    editor.style.outline = '2px solid #111827';
    editor.style.outlineOffset = '0px';
    editor.style.boxShadow = '0 0 0 3px rgba(17, 24, 39, 0.1), 0 8px 24px rgba(29, 36, 50, 0.08)';
    editor.style.caretColor = '#111827';
    autoGrow = true;
  } else if (editing.kind === 'shape') {
    const style = element.style;
    const box = shapeLabelBox(element.shape, element.x, element.y, element.w, element.h);
    const client = editorClientRectFromWorld(box.x, box.y, box.w, box.h);
    const fontSize = style.fontSize * scale;
    const lineHeight = style.fontSize * 1.35 * scale;
    applyEditorBox(editor, client);
    editor.value = element.text || '';
    editor.placeholder = '输入文字…';
    editor.style.fontSize = `${fontSize}px`;
    editor.style.lineHeight = `${lineHeight}px`;
    editor.style.fontWeight = '500';
    editor.style.color = style.textColor;
    editor.style.textAlign = 'center';
    editor.style.padding = `${Math.max(0, (client.height - lineHeight) / 2)}px 0 0 0`;
    editor.style.borderRadius = '7px';
  } else if (editing.kind === 'table') {
    const style = element.style;
    const cellW = element.w / element.cols;
    const cellH = element.h / element.rows;
    const local = worldToLocal(element.x + editing.col * cellW, element.y + editing.row * cellH);
    const inset = 1.5;
    const client = {
      left: svgRect.left + local.x + inset,
      top: svgRect.top + local.y + inset,
      width: cellW * scale - inset * 2,
      height: cellH * scale - inset * 2
    };
    const fontSize = style.fontSize * scale;
    const lineHeight = style.fontSize * 1.36 * scale;
    applyEditorBox(editor, client);
    editor.value = (element.cells[editing.row] && element.cells[editing.row][editing.col]) || '';
    editor.style.fontSize = `${fontSize}px`;
    editor.style.lineHeight = `${lineHeight}px`;
    editor.style.fontWeight = element.style.header && editing.row === 0 ? '600' : '400';
    editor.style.color = style.textColor;
    editor.style.textAlign = 'left';
    editor.style.padding = `${Math.max(2 * scale, (client.height - lineHeight) / 2)}px ${Math.max(4, 9 * scale)}px 0`;
    editor.style.borderRadius = '4px';
  } else if (editing.kind === 'mind') {
    const layout = getMindLayout(element);
    const node = layout.nodeById.get(editing.nodeId);
    if (!node) {
      state.editing = null;
      renderAll();
      return;
    }
    const paint = mindNodePaint(element, node.depth);
    const client = editorClientRectFromWorld(element.x + node.x, element.y + node.y, node.w, node.h);
    const fontSize = node.fontSize * scale;
    const lineHeight = node.fontSize * 1.38 * scale;
    applyEditorBox(editor, client);
    editor.value = node.text || '';
    editor.style.fontSize = `${fontSize}px`;
    editor.style.lineHeight = `${lineHeight}px`;
    editor.style.fontWeight = String(node.weight);
    editor.style.color = paint.text;
    editor.style.textAlign = 'center';
    editor.style.padding = `${Math.max(0, (client.height - lineHeight) / 2)}px ${16 * scale}px 0`;
    editor.style.borderRadius = `${Math.min(node.depth === 0 ? 22 : 12, node.h / 2) * scale}px`;
    editor.style.outline = node.depth === 0 ? '2px solid rgba(255,255,255,0.94)' : '2px solid #4f46e5';
    editor.style.outlineOffset = node.depth === 0 ? '2px' : '0px';
  }

  editor.style.overflowY = autoGrow ? 'hidden' : 'auto';

  let textScrollMode = false;
  let textScrollToggle = null;
  let textScrollMaxHeight = 0;

  function growTextEditor() {
    if (!autoGrow) return;
    editor.style.height = 'auto';
    editor.style.height = `${Math.max(minHeight, editor.scrollHeight)}px`;
  }

  function positionTextScrollToggle() {
    if (!textScrollToggle || textScrollToggle.hidden) return;
    const rect = editor.getBoundingClientRect();
    const buttonWidth = textScrollToggle.offsetWidth || 88;
    const buttonHeight = textScrollToggle.offsetHeight || 30;
    const margin = 8;
    const gap = 8;
    let left = rect.right + gap;
    if (left + buttonWidth > window.innerWidth - margin) left = rect.left - buttonWidth - gap;
    left = clamp(left, margin, Math.max(margin, window.innerWidth - buttonWidth - margin));
    let top = rect.top + 2;
    top = clamp(top, margin, Math.max(margin, window.innerHeight - buttonHeight - margin));
    textScrollToggle.style.left = `${Math.round(left)}px`;
    textScrollToggle.style.top = `${Math.round(top)}px`;
  }

  function updateTextScrollControl() {
    if (!textScrollToggle) return;
    const large = editor.scrollHeight > textScrollMaxHeight + 0.5;
    const show = textScrollMode || large;
    textScrollToggle.hidden = !show;
    textScrollToggle.classList.toggle('active', textScrollMode);
    textScrollToggle.setAttribute('aria-pressed', String(textScrollMode));
    const label = textScrollToggle.querySelector('span');
    if (label) label.textContent = textScrollMode ? '退出滚动' : '滚动模式';
    const description = textScrollMode ? '退出滚动条模式，恢复自动高度' : '切换为带滚动条的文本框';
    textScrollToggle.title = description;
    textScrollToggle.setAttribute('aria-label', description);
    if (show) positionTextScrollToggle();
  }

  function setTextScrollMode(enabled) {
    if (!textScrollToggle) return;
    textScrollMode = Boolean(enabled);
    editor.classList.toggle('scroll-mode', textScrollMode);
    if (textScrollMode) {
      editor.style.overflowY = 'auto';
      editor.style.height = `${textScrollMaxHeight}px`;
    } else {
      editor.style.overflowY = 'hidden';
      editor.style.scrollTop = 0;
      growTextEditor();
    }
    updateTextScrollControl();
    editor.focus({ preventScroll: true });
  }

  if (editing.kind === 'text') {
    textScrollMaxHeight = textLineHeight * TEXT_SCROLL_VISIBLE_LINES + textPaddingTop;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'text-scroll-toggle';
    toggle.hidden = true;
    toggle.tabIndex = -1;
    toggle.innerHTML = `${icon('scroll', 14)}<span>滚动模式</span>`;
    toggle.addEventListener('mousedown', (event) => event.preventDefault());
    toggle.addEventListener('click', () => setTextScrollMode(!textScrollMode));
    document.body.appendChild(toggle);
    app.editorToggle = toggle;
    textScrollToggle = toggle;
  }

  editor.addEventListener('input', () => {
    if (app.editor !== editor) return;
    if (autoGrow && !textScrollMode) growTextEditor();
    if (textScrollToggle) updateTextScrollControl();
  });

  editor.addEventListener('keydown', (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    const modifier = event.ctrlKey || event.metaKey;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finishEditing(true);
      return;
    }

    if (event.key === 'Tab') {
      if (editing.kind === 'table') {
        event.preventDefault();
        event.stopPropagation();
        tableMoveFromEditor(event.shiftKey ? 'prev' : 'next');
        return;
      }
      if (editing.kind === 'mind') {
        event.preventDefault();
        event.stopPropagation();
        mindCommitAndAdd('child');
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      finishEditing(true);
      return;
    }

    if (event.key === 'Enter') {
      if (modifier) {
        event.preventDefault();
        event.stopPropagation();
        finishEditing(true);
        return;
      }
      if (editing.kind === 'text') return;
      if (editing.kind === 'table') {
        event.preventDefault();
        event.stopPropagation();
        tableMoveFromEditor(event.shiftKey ? 'prev-row' : 'next-row');
        return;
      }
      if (event.shiftKey) return;
      if (editing.kind === 'mind') {
        event.preventDefault();
        event.stopPropagation();
        mindCommitAndAdd('sibling');
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      finishEditing(true);
    }
  });

  editor.addEventListener('blur', (event) => {
    if (app.editor !== editor) return;
    const next = event.relatedTarget;
    if (next && next.closest && next.closest('.text-scroll-toggle')) return;
    const keepInspector = Boolean(next && next.closest && next.closest('#inspector'));
    finishEditing(true, { keepInspector });
  });

  document.body.appendChild(editor);
  app.editor = editor;

  requestAnimationFrame(() => {
    if (app.editor !== editor) return;
    editor.focus({ preventScroll: true });
    if (editing.kind === 'text') {
      const end = editor.value.length;
      editor.setSelectionRange(end, end);
      growTextEditor();
      updateTextScrollControl();
    } else {
      editor.select();
    }
  });
}

function finishEditing(save = true, options = {}) {
  const editing = state.editing;
  if (!editing) return;

  const editor = app.editor;
  const value = editor ? editor.value : '';
  state.editing = null;
  closeInlineEditor();

  if (save) {
    const element = getElement(editing.elementId);
    if (element) {
      if (editing.kind === 'text') {
        element.text = value;
        if (!element.text.trim()) {
          removeElementsDeep([element.id]);
          state.selectedIds = state.selectedIds.filter((id) => id !== element.id);
        } else {
          fitTextElementWidth(element);
          syncTextElement(element);
        }
      } else if (editing.kind === 'shape') {
        element.text = value;
      } else if (editing.kind === 'table') {
        if (element.cells[editing.row]) element.cells[editing.row][editing.col] = value;
      } else if (editing.kind === 'mind') {
        const found = findMindNode(element.tree, editing.nodeId);
        if (found) found.node.text = value.trim() ? value : '新主题';
      }
    }
  }

  sanitizeSelection();
  renderAll();
  syncBoardChrome();

  if (save) {
    const after = JSON.stringify(state.elements);
    if (after !== editing.before) {
      pushHistory();
    } else {
      scheduleSave();
    }
  }

  if (options.keepInspector) {
    // The click that caused the blur is still being delivered to the old inspector DOM.
    updateHistoryButtons();
  } else {
    renderInspector();
  }
}

/* ---------- Table navigation ---------- */

function addTableRowRaw(table) {
  const rowHeight = table.h / Math.max(1, table.rows);
  table.cells.push(new Array(table.cols).fill(''));
  table.rows += 1;
  table.h = rowHeight * table.rows;
}

function addTableColRaw(table) {
  const colWidth = table.w / Math.max(1, table.cols);
  for (const row of table.cells) row.push('');
  table.cols += 1;
  table.w = colWidth * table.cols;
}

function removeTableRowRaw(table) {
  if (table.rows <= 1) return false;
  const rowHeight = table.h / table.rows;
  table.cells.pop();
  table.rows -= 1;
  table.h = rowHeight * table.rows;
  return true;
}

function removeTableColRaw(table) {
  if (table.cols <= 1) return false;
  const colWidth = table.w / table.cols;
  for (const row of table.cells) row.pop();
  table.cols -= 1;
  table.w = colWidth * table.cols;
  return true;
}

function mutateSelectedTable(action) {
  if (state.editing) finishEditing(true);
  const table = getSelectedElements().find((element) => element.type === 'table');
  if (!table) return;
  const before = JSON.stringify(state.elements);

  if (action === 'add-row') addTableRowRaw(table);
  else if (action === 'add-col') addTableColRaw(table);
  else if (action === 'remove-row') removeTableRowRaw(table);
  else if (action === 'remove-col') removeTableColRaw(table);

  if (before === JSON.stringify(state.elements)) return;
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function tableMoveFromEditor(direction) {
  const editing = state.editing;
  if (!editing || editing.kind !== 'table') return;
  const tableId = editing.elementId;
  const row = editing.row;
  const col = editing.col;

  finishEditing(true);

  const table = getElement(tableId);
  if (!table || table.type !== 'table') return;

  const before = JSON.stringify(state.elements);
  let nextRow = row;
  let nextCol = col;

  if (direction === 'next') {
    if (col < table.cols - 1) {
      nextCol += 1;
    } else if (row < table.rows - 1) {
      nextRow += 1;
      nextCol = 0;
    } else {
      addTableRowRaw(table);
      nextRow = table.rows - 1;
      nextCol = 0;
    }
  } else if (direction === 'prev') {
    if (col > 0) {
      nextCol -= 1;
    } else if (row > 0) {
      nextRow -= 1;
      nextCol = table.cols - 1;
    } else {
      renderAll();
      renderInspector();
      return;
    }
  } else if (direction === 'next-row') {
    if (row < table.rows - 1) {
      nextRow += 1;
    } else {
      addTableRowRaw(table);
      nextRow = table.rows - 1;
    }
  } else if (direction === 'prev-row') {
    if (row > 0) nextRow -= 1;
    else {
      renderAll();
      renderInspector();
      return;
    }
  }

  state.selectedIds = [table.id];
  state.activeMind = null;
  renderAll();
  renderInspector();
  beginEditing({ elementId: table.id, kind: 'table', row: nextRow, col: nextCol, before });
}

/* ---------- Mind map helpers ---------- */

function getSelectedMind() {
  const selected = getSelectedElements();
  return selected.length === 1 && selected[0].type === 'mindmap' ? selected[0] : null;
}

function getActiveMindContext(map, fallbackRoot = true) {
  if (!map) return null;
  if (state.activeMind && state.activeMind.mapId === map.id) {
    const found = findMindNode(map.tree, state.activeMind.nodeId);
    if (found) return found;
  }
  if (!fallbackRoot) return null;
  return findMindNode(map.tree, map.tree.id);
}

function chooseRootBranchSide(map) {
  let right = 0;
  let left = 0;
  for (const child of map.tree.children) {
    if (child.side === 'left') left += 1;
    else right += 1;
  }
  return left < right ? 'left' : 'right';
}

function addMindChildRaw(map, parentId) {
  const found = findMindNode(map.tree, parentId);
  if (!found) return null;
  const node = createMindNode('新主题');
  if (found.node.id === map.tree.id) {
    node.side = chooseRootBranchSide(map);
  } else {
    node.side = found.topBranch ? found.topBranch.side || 'right' : 'right';
  }
  found.node.children.push(node);
  return node;
}

function addMindSiblingRaw(map, nodeId) {
  const found = findMindNode(map.tree, nodeId);
  if (!found) return null;
  if (!found.parent) return addMindChildRaw(map, map.tree.id);
  const node = createMindNode('新主题');
  if (found.depth === 1) node.side = found.node.side || 'right';
  found.parent.children.splice(found.index + 1, 0, node);
  return node;
}

function beginMindNodeEditAfterAdd(map, refId, method, edit) {
  if (state.editing) finishEditing(true);
  const freshMap = getElement(map.id);
  if (!freshMap || freshMap.type !== 'mindmap') return null;
  const freshBefore = JSON.stringify(state.elements);
  const node = method === 'sibling' ? addMindSiblingRaw(freshMap, refId) : addMindChildRaw(freshMap, refId);
  if (!node) return null;

  state.selectedIds = [freshMap.id];
  state.activeMind = { mapId: freshMap.id, nodeId: node.id };
  state.tool = 'select';
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();

  if (edit) {
    beginEditing({
      elementId: freshMap.id,
      kind: 'mind',
      nodeId: node.id,
      before: freshBefore
    });
  } else {
    pushHistory();
    renderInspector();
  }
  return node;
}

function mindAddChildFromAction(mapId, parentId, options = {}) {
  const map = getElement(mapId);
  if (!map || map.type !== 'mindmap') return;
  beginMindNodeEditAfterAdd(map, parentId, 'child', options.edit !== false);
}

function mindAddSiblingFromAction(mapId, nodeId, options = {}) {
  const map = getElement(mapId);
  if (!map || map.type !== 'mindmap') return;
  beginMindNodeEditAfterAdd(map, nodeId, 'sibling', options.edit !== false);
}

function collectMindNodeIds(node) {
  const ids = [];
  function walk(current) {
    if (!current) return;
    ids.push(current.id);
    current.children.forEach(walk);
  }
  walk(node);
  return ids;
}

function detachCommentsForMindNodes(mapId, nodeIds) {
  const removed = new Set(nodeIds);
  const affected = state.comments.filter((comment) => comment.targetId === mapId && removed.has(comment.targetNodeId));
  if (!affected.length) return;
  const boundsMap = new Map(affected.map((comment) => [comment.id, getCommentWindowBounds(comment)]));
  for (const comment of affected) {
    const bounds = boundsMap.get(comment.id);
    if (bounds) {
      comment.x = bounds.x + bounds.w / 2;
      comment.y = bounds.y + bounds.h / 2;
    }
    comment.targetId = null;
    comment.targetNodeId = null;
    comment.offsetX = 0;
    comment.offsetY = 0;
  }
}

function detachLinesForMindNodes(mapId, nodeIds) {
  const removed = new Set(nodeIds);
  for (const element of state.elements) {
    if (element.type !== 'line') continue;
    if (element.startId === mapId && removed.has(element.startNodeId)) element.startNodeId = null;
    if (element.endId === mapId && removed.has(element.endNodeId)) element.endNodeId = null;
  }
}

function deleteActiveMindNode(map) {
  if (!map || map.type !== 'mindmap') return false;
  if (!state.activeMind || state.activeMind.mapId !== map.id) return false;
  const found = findMindNode(map.tree, state.activeMind.nodeId);
  if (!found || found.depth === 0) return false;
  const parentId = found.parent.id;
  detachCommentsForMindNodes(map.id, collectMindNodeIds(found.node));
  detachLinesForMindNodes(map.id, collectMindNodeIds(found.node));
  found.parent.children.splice(found.index, 1);
  state.activeMind = { mapId: map.id, nodeId: parentId };
  return true;
}

function mindDeleteNodeFromAction(mapId, nodeId) {
  if (state.editing) finishEditing(true);
  const map = getElement(mapId);
  if (!map || map.type !== 'mindmap') return;
  const found = findMindNode(map.tree, nodeId);
  if (!found) return;

  if (found.depth === 0) {
    removeElementsDeep([map.id]);
    state.selectedIds = state.selectedIds.filter((id) => getElement(id));
    state.activeMind = null;
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
    return;
  }

  detachCommentsForMindNodes(map.id, collectMindNodeIds(found.node));
  detachLinesForMindNodes(map.id, collectMindNodeIds(found.node));
  found.parent.children.splice(found.index, 1);
  state.selectedIds = [map.id];
  state.activeMind = { mapId: map.id, nodeId: found.parent.id };
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function mindCommitAndAdd(method) {
  const editing = state.editing;
  if (!editing || editing.kind !== 'mind') return;
  const mapId = editing.elementId;
  const nodeId = editing.nodeId;
  finishEditing(true);
  const map = getElement(mapId);
  if (!map || map.type !== 'mindmap') return;
  beginMindNodeEditAfterAdd(map, nodeId, method, true);
}

function mindInspectorAction(mode) {
  if (state.editing) finishEditing(true);
  const map = getSelectedMind();
  if (!map) return;

  if (mode === 'delete') {
    if (!state.activeMind || state.activeMind.mapId !== map.id) return;
    const found = findMindNode(map.tree, state.activeMind.nodeId);
    if (!found || found.depth === 0) return;
    if (!deleteActiveMindNode(map)) return;
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
    return;
  }

  const context = getActiveMindContext(map, true);
  if (!context) return;
  if (mode === 'child') {
    beginMindNodeEditAfterAdd(map, context.node.id, 'child', true);
  } else if (mode === 'sibling') {
    beginMindNodeEditAfterAdd(map, context.node.id, 'sibling', true);
  }
}

/* ---------- Flowchart quick add ---------- */

const FLOW_SUCCESSOR_DIRECTION_ORDERS = {
  right: ['right', 'down', 'left', 'up'],
  left: ['left', 'down', 'right', 'up'],
  down: ['down', 'right', 'left', 'up'],
  up: ['up', 'right', 'left', 'down']
};

function flowDirectionFromVector(dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

function preferredSuccessorDirection(shape) {
  const attached = state.elements.filter(
    (element) => element.type === 'line' && (element.startId === shape.id || element.endId === shape.id)
  );
  const line = attached.find((element) => element.startId === shape.id) || attached.find((element) => element.endId === shape.id);
  if (line) {
    const geometry = getLineGeometry(line);
    const direction = flowDirectionFromVector(geometry.end.x - geometry.start.x, geometry.end.y - geometry.start.y);
    if (direction) return direction;
  }
  return 'right';
}

function flowSuccessorObstacles(shape) {
  const obstacles = [];
  for (const element of state.elements) {
    if (element.id === shape.id || element.type === 'line') continue;
    if (element.type === 'mindmap') {
      const layout = getMindLayout(element);
      for (const node of layout.nodes) {
        obstacles.push({ x: element.x + node.x, y: element.y + node.y, w: node.w, h: node.h });
      }
      continue;
    }
    obstacles.push(boundsOf(element));
  }
  return obstacles;
}

function flowSuccessorPosition(shape, width, height, direction, gap = 72) {
  const centeredX = shape.x + (shape.w - width) / 2;
  const centeredY = shape.y + (shape.h - height) / 2;
  if (direction === 'left') return { x: shape.x - gap - width, y: centeredY };
  if (direction === 'down') return { x: centeredX, y: shape.y + shape.h + gap };
  if (direction === 'up') return { x: centeredX, y: shape.y - gap - height };
  return { x: shape.x + shape.w + gap, y: centeredY };
}

function findFlowSuccessorSpot(shape, width, height) {
  const preferred = preferredSuccessorDirection(shape);
  const order = FLOW_SUCCESSOR_DIRECTION_ORDERS[preferred] || FLOW_SUCCESSOR_DIRECTION_ORDERS.right;
  const obstacles = flowSuccessorObstacles(shape);
  const blocked = [...obstacles, boundsOf(shape)];
  const gap = 72;

  for (const direction of order) {
    const candidate = flowSuccessorPosition(shape, width, height, direction, gap);
    if (!blocked.some((obstacle) => boundsIntersect(obstacle, candidate))) return candidate;
  }

  const content = unionBounds(obstacles);
  if (content) {
    const farCandidates = [
      { x: content.x + content.w + gap, y: shape.y + (shape.h - height) / 2 },
      { x: shape.x + (shape.w - width) / 2, y: content.y + content.h + gap },
      { x: content.x - gap - width, y: shape.y + (shape.h - height) / 2 },
      { x: shape.x + (shape.w - width) / 2, y: content.y - gap - height }
    ].filter((candidate) => !blocked.some((obstacle) => boundsIntersect(obstacle, candidate)));

    if (farCandidates.length) {
      const shapeCenter = rectCenter(boundsOf(shape));
      farCandidates.sort((a, b) => {
        const centerA = rectCenter(a);
        const centerB = rectCenter(b);
        return (
          Math.hypot(centerA.x - shapeCenter.x, centerA.y - shapeCenter.y) -
          Math.hypot(centerB.x - shapeCenter.x, centerB.y - shapeCenter.y)
        );
      });
      return farCandidates[0];
    }
  }

  return flowSuccessorPosition(shape, width, height, preferred, gap);
}

function addFlowSuccessor(shapeId) {
  if (state.editing) finishEditing(true);
  const shape = getElement(shapeId);
  if (!shape || shape.type !== 'shape' || !FLOW_SUCCESSOR_SHAPES.has(shape.shape)) return null;

  const [width, height] = SHAPE_DEFAULT_SIZES.process;
  const position = findFlowSuccessorSpot(shape, width, height);
  const nextShape = createShapeElement('process', position.x, position.y, width, height);
  const connector = createLineElement(
    { x: position.x, y: position.y },
    { x: position.x + width, y: position.y + height },
    { startId: shape.id, endId: nextShape.id }
  );
  connector.style.startArrow = false;
  connector.style.endArrow = true;
  connector.style.routing = 'straight';

  state.elements.push(nextShape, connector);
  state.selectedIds = [nextShape.id];
  state.activeMind = null;
  state.tool = 'select';
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  revealWorldRect(boundsOf(nextShape), { left: 92, right: 56, top: 36, bottom: 72 });
  syncBoardChrome();
  pushHistory();
  renderInspector();
  return nextShape;
}

/* ---------- Structural commands ---------- */

function cloneElements(elements, offset = 24) {
  const idMap = new Map();
  const groupMap = new Map();
  const pairs = elements.map((original) => {
    const clone = deepClone(original);
    clone.id = uid('el');
    if (clone.groupId) {
      if (!groupMap.has(clone.groupId)) groupMap.set(clone.groupId, uid('grp'));
      clone.groupId = groupMap.get(clone.groupId);
    } else {
      clone.groupId = null;
    }
    idMap.set(original.id, clone.id);
    return { original, clone };
  });

  for (const { original, clone } of pairs) {
    if (clone.type === 'line') {
      const geometry = getLineGeometry(original);
      clone.startId = original.startId && idMap.has(original.startId) ? idMap.get(original.startId) : null;
      clone.endId = original.endId && idMap.has(original.endId) ? idMap.get(original.endId) : null;
      clone.startNodeId = clone.startId ? original.startNodeId || null : null;
      clone.endNodeId = clone.endId ? original.endNodeId || null : null;
      clone.x1 = (clone.startId ? original.x1 : geometry.start.x) + offset;
      clone.y1 = (clone.startId ? original.y1 : geometry.start.y) + offset;
      clone.x2 = (clone.endId ? original.x2 : geometry.end.x) + offset;
      clone.y2 = (clone.endId ? original.y2 : geometry.end.y) + offset;
    } else {
      clone.x += offset;
      clone.y += offset;
      if (clone.type === 'text') syncTextElement(clone);
    }
  }

  return pairs.map(({ clone }) => clone);
}

function duplicateSelection() {
  if (state.editing) finishEditing(true);
  const selected = getSelectedElements();
  if (!selected.length) return;
  const clones = cloneElements(selected, 24);
  state.elements.push(...clones);
  state.selectedIds = clones.map((element) => element.id);
  state.activeMind = null;
  state.tool = 'select';
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function copySelection() {
  if (state.editing) finishEditing(true);
  const selected = getSelectedElements();
  if (!selected.length) return;
  clipboard = deepClone(selected);
  showToast(`已复制 ${selected.length} 个对象`);
}

function pasteClipboard() {
  if (!clipboard || !clipboard.length) return;
  if (state.editing) finishEditing(true);
  const clones = cloneElements(clipboard, 28);
  state.elements.push(...clones);
  state.selectedIds = clones.map((element) => element.id);
  state.activeMind = null;
  state.tool = 'select';
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function bringToFront() {
  if (state.editing) finishEditing(true);
  const ids = new Set(state.selectedIds);
  if (!ids.size) return;
  const moving = state.elements.filter((element) => ids.has(element.id));
  state.elements = [...state.elements.filter((element) => !ids.has(element.id)), ...moving];
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function sendToBack() {
  if (state.editing) finishEditing(true);
  const ids = new Set(state.selectedIds);
  if (!ids.size) return;
  const moving = state.elements.filter((element) => ids.has(element.id));
  state.elements = [...moving, ...state.elements.filter((element) => !ids.has(element.id))];
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function overlappingElementsOf(element) {
  if (!element) return [];
  const bounds = boundsOf(element);
  return state.elements.filter((item) => item.id === element.id || boundsIntersect(bounds, boundsOf(item)));
}

function elementLayerName(element) {
  if (!element) return '对象';
  const snippet = (value, limit = 16) => {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    return text.length > limit ? `${text.slice(0, limit)}…` : text;
  };
  if (element.type === 'shape') {
    return snippet(element.text) || SHAPE_DEFS[element.shape]?.name || '形状';
  }
  if (element.type === 'text') return snippet(element.text) || '文本';
  if (element.type === 'markdown') {
    const first = String(element.source || '').split('\n').find((line) => line.trim()) || '';
    return snippet(first.replace(/^#{1,6}\s*/, '')) || 'Markdown 卡片';
  }
  if (element.type === 'todo') return snippet(element.title) || '待办';
  if (element.type === 'filelink') return snippet(element.label) || '文件链接';
  if (element.type === 'mindmap') return snippet(element.tree?.text) || '思维导图';
  return ELEMENT_TYPE_LABELS[element.type] || '对象';
}

function elementLayerMoveInfo(element, direction) {
  if (!element) return { mode: 'global', target: null, group: [], position: 0, total: 0 };
  const group = overlappingElementsOf(element);
  const index = state.elements.indexOf(element);
  if (group.length > 1) {
    const groupIndex = group.findIndex((item) => item.id === element.id);
    return {
      mode: 'overlap',
      target: group[groupIndex + direction] || null,
      group,
      position: groupIndex + 1,
      total: group.length
    };
  }
  return {
    mode: 'global',
    target: state.elements[index + direction] || null,
    group,
    position: index + 1,
    total: state.elements.length
  };
}

function moveSelectionLayer(direction) {
  if (direction !== 1 && direction !== -1) return false;
  if (state.editing) finishEditing(true);
  const selected = getSelectedElements();
  if (selected.length !== 1) return false;
  const element = selected[0];
  const info = elementLayerMoveInfo(element, direction);
  if (!info.target) return false;
  const index = state.elements.indexOf(element);
  const target = info.target;
  state.elements.splice(index, 1);
  const targetIndex = state.elements.indexOf(target);
  if (targetIndex < 0) return false;
  state.elements.splice(direction > 0 ? targetIndex + 1 : targetIndex, 0, element);
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  const status = elementLayerMoveInfo(element, direction);
  const groupLabel = status.mode === 'overlap' ? '重叠层' : '全局层';
  showToast(`已移到「${elementLayerName(target)}」${direction > 0 ? '上方' : '下方'} · ${groupLabel} ${status.position} / ${status.total}（自下而上）`);
  return true;
}

function deleteSelection({ wholeMap = false } = {}) {
  if (state.editing) finishEditing(true);
  const selected = getSelectedElements();
  if (!selected.length) return;

  if (!wholeMap && selected.length === 1 && selected[0].type === 'mindmap') {
    const map = selected[0];
    if (state.activeMind && state.activeMind.mapId === map.id) {
      const found = findMindNode(map.tree, state.activeMind.nodeId);
      if (found && found.depth > 0) {
        if (deleteActiveMindNode(map)) {
          renderAll();
          syncBoardChrome();
          pushHistory();
          renderInspector();
          return;
        }
      }
    }
  }

  const removedIds = new Set(selected.map((element) => element.id));
  removeElementsDeep(removedIds);
  state.selectedIds = [];
  state.activeMind = null;
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

/* ---------- Style and tool-setting mutations ---------- */

function styleSupports(element, key) {
  const support = STYLE_SUPPORT[key];
  return Boolean(support && support.has(element.type));
}

function setElementProp(prop, rawValue, options = {}) {
  const { commit = true, refresh = commit } = options;
  const selected = getSelectedElements();
  if (!selected.length) return false;
  let changed = false;

  const assign = (element, key, value) => {
    if (JSON.stringify(element.style[key]) === JSON.stringify(value)) return false;
    element.style[key] = value;
    return true;
  };

  for (const element of selected) {
    if (prop === 'theme' && element.type === 'mindmap') {
      const value = clamp(Math.round(Number(rawValue) || 0), 0, MIND_THEMES.length - 1);
      if (element.theme !== value) {
        element.theme = value;
        changed = true;
      }
      continue;
    }
    if (prop === 'fontSize' && element.type === 'mindmap') {
      const value = clamp(Number(rawValue) || element.fontSize, 10, 40);
      if (element.fontSize !== value) {
        element.fontSize = value;
        changed = true;
      }
      continue;
    }
    if (!prop.startsWith('style.')) continue;
    const key = prop.slice(6);
    if (!styleSupports(element, key)) continue;

    let value = rawValue;
    if (key === 'strokeWidth') value = clamp(Number(value) || 1, 1, 20);
    else if (key === 'fontSize') value = clamp(Number(value) || 10, 8, 120);
    else if (key === 'header') value = value === true || value === 'true';
    else if (key === 'startArrow' || key === 'endArrow' || key === 'dashed') value = value === true || value === 'true';
    else if (key === 'fill') value = validColor(value, element.style.fill || '#ffffff', true);
    else if (key === 'headerFill') value = validColor(value, element.style.headerFill || '#f8fafc', true);
    else if (key === 'stroke') value = validColor(value, element.style.stroke || '#475569', false);
    else if (key === 'textColor') value = validColor(value, element.style.textColor || '#1f2937', false);
    else if (key === 'routing') value = ['straight', 'elbow', 'curve'].includes(value) ? value : element.style.routing;
    else if (key === 'textAlign') value = ['left', 'center', 'right'].includes(value) ? value : element.style.textAlign;
    else if (key === 'fontWeight') {
      if (typeof value === 'boolean') value = value ? 700 : 400;
      value = [400, 500, 600, 700, 800].includes(Number(value)) ? Number(value) : element.style.fontWeight;
    } else if (key === 'fontStyle') {
      if (typeof value === 'boolean') value = value ? 'italic' : 'normal';
      value = value === 'italic' ? 'italic' : 'normal';
    } else if (key === 'textColor') {
      value = validColor(value, element.style.textColor || '#1f2937', false);
    }

    if (assign(element, key, value)) changed = true;
  }

  if (!changed) return false;
  renderAll();
  if (commit) {
    syncBoardChrome();
    pushHistory();
    if (refresh) renderInspector();
  } else if (refresh) {
    renderInspector();
  }
  return true;
}

function setToolSetting(section, prop, rawValue, options = {}) {
  const { refresh = true } = options;
  const settings = state.toolSettings[section];
  if (!settings) return false;

  let value = rawValue;
  if (section === 'pen') {
    if (prop === 'stroke') settings.stroke = validColor(value, settings.stroke, false);
    else if (prop === 'strokeWidth') settings.strokeWidth = clamp(Number(value) || 1, 1, 30);
  } else if (section === 'shape') {
    if (prop === 'shape') {
      if (SHAPE_DEFS[value]) settings.shape = value;
    } else if (prop === 'stroke') settings.stroke = validColor(value, settings.stroke, false);
    else if (prop === 'strokeWidth') settings.strokeWidth = clamp(Number(value) || 1, 1, 20);
    else if (prop === 'fontSize') settings.fontSize = clamp(Number(value) || 10, 8, 96);
  } else if (section === 'line') {
    if (prop === 'stroke') settings.stroke = validColor(value, settings.stroke, false);
    else if (prop === 'strokeWidth') settings.strokeWidth = clamp(Number(value) || 1, 1, 20);
    else if (prop === 'routing') settings.routing = ['straight', 'elbow', 'curve'].includes(value) ? value : settings.routing;
    else if (prop === 'startArrow' || prop === 'endArrow' || prop === 'dashed') settings[prop] = value === true || value === 'true';
  } else if (section === 'text') {
    if (prop === 'textColor') settings.textColor = validColor(value, settings.textColor, false);
    else if (prop === 'fontSize') settings.fontSize = clamp(Number(value) || 20, 8, 120);
    else if (prop === 'textAlign') settings.textAlign = ['left', 'center', 'right'].includes(value) ? value : settings.textAlign;
    else if (prop === 'fontWeight') settings.fontWeight = (value === true || value === 'true') ? 700 : 400;
    else if (prop === 'fontStyle') settings.fontStyle = (value === true || value === 'true' || value === 'italic') ? 'italic' : 'normal';
  } else if (section === 'table') {
    if (prop === 'stroke') settings.stroke = validColor(value, settings.stroke, false);
    else if (prop === 'strokeWidth') settings.strokeWidth = clamp(Number(value) || 1, 1, 20);
    else if (prop === 'fontSize') settings.fontSize = clamp(Number(value) || 15, 8, 60);
    else if (prop === 'header') settings.header = value === true || value === 'true';
  } else if (section === 'mindmap') {
    if (prop === 'theme') settings.theme = clamp(Math.round(Number(value) || 0), 0, MIND_THEMES.length - 1);
    else if (prop === 'fontSize') settings.fontSize = clamp(Number(value) || 17, 10, 40);
  }

  scheduleSave();
  if (typeof refreshShapeFlyout === 'function') refreshShapeFlyout();
  if (refresh) renderInspector();
  return true;
}

function setCanvasSetting(prop, rawValue, commit = true) {
  let changed = false;
  if (prop === 'background') {
    const next = ['dots', 'grid', 'plain'].includes(rawValue) ? rawValue : state.background;
    if (next !== state.background) {
      state.background = next;
      changed = true;
    }
  } else if (prop === 'backgroundColor') {
    const next = validColor(rawValue, state.backgroundColor || CANVAS_BG_DEFAULT, false);
    if (next !== state.backgroundColor) {
      state.backgroundColor = next;
      changed = true;
    }
  } else {
    return false;
  }
  if (!changed && !commit) return false;
  if (changed) updateBackground();
  if (commit) {
    pushHistory();
  }
  return changed;
}
