'use strict';

/* ==========================================================================
   墨板 · 入口：界面事件、指针交互、键盘、导出与示例
   ========================================================================== */

let toastTimer = null;
let resizeFrame = null;

const TOOL_KEYS = {
  v: 'select',
  h: 'hand',
  p: 'pen',
  e: 'eraser',
  l: 'line',
  s: 'shape',
  m: 'mindmap',
  b: 'table',
  t: 'text',
  d: 'todo',
  a: 'comment'
};

const TABLE_PICKER_MAX_ROWS = 8;
const TABLE_PICKER_MAX_COLS = 8;

/* ---------- DOM & icons ---------- */

function cacheDom() {
  app = {
    root: document.getElementById('app'),
    svg: document.getElementById('board'),
    world: document.getElementById('world'),
    worldOverlay: document.getElementById('world-overlay'),
    commentLayer: document.getElementById('world-comments'),
    overlay: document.getElementById('overlay'),
    canvasWrap: document.getElementById('canvas-wrap'),
    title: document.getElementById('board-title'),
    boardBar: document.getElementById('board-bar'),
    boardTabs: document.getElementById('board-tabs'),
    boardAdd: document.getElementById('board-add'),
    boardLibraryBtn: document.getElementById('board-library-btn'),
    boardLibraryMenu: document.getElementById('board-library-menu'),
    toolRail: document.getElementById('tool-rail'),
    shapeFlyout: document.getElementById('shape-flyout'),
    tableFlyout: document.getElementById('table-flyout'),
    hintBar: document.getElementById('hint-bar'),
    inspector: document.getElementById('inspector'),
    inspectorBody: document.getElementById('inspector-body'),
    inspectorTitle: document.getElementById('inspector-title'),
    inspectorToggle: document.getElementById('inspector-toggle'),
    inspectorClose: document.getElementById('inspector-close'),
    undoBtn: document.getElementById('undo-btn'),
    redoBtn: document.getElementById('redo-btn'),
    fileBtn: document.getElementById('file-btn'),
    fileMenu: document.getElementById('file-menu'),
    importInput: document.getElementById('import-input'),
    contextMenu: document.getElementById('context-menu'),
    contextMenuElementId: null,
    contextMenuNodeId: null,
    canvasMenu: document.getElementById('canvas-context-menu'),
    canvasMenuContext: null,
    canvasShapePicker: document.getElementById('canvas-shape-picker'),
    canvasShapePickerContext: null,
    commentMenu: document.getElementById('comment-context-menu'),
    commentMenuDeleteLabel: document.getElementById('comment-menu-delete-label'),
    commentMenuContext: null,
    connectorMenu: document.getElementById('connector-shape-menu'),
    connectorMenuGrid: document.getElementById('connector-shape-grid'),
    connectorMenuClose: document.getElementById('connector-shape-close'),
    connectorMenuCustomize: document.getElementById('connector-shape-customize'),
    connectorMenuContext: null,
    connectorShapeIds: [],
    selectionQuickbar: document.getElementById('selection-quickbar'),
    selectionQuickbarCount: document.getElementById('selection-quickbar-count'),
    selectionQuickbarLock: document.getElementById('selection-quickbar-lock'),
    selectionQuickbarLockIcon: document.getElementById('selection-quickbar-lock-icon'),
    selectionQuickbarLockLabel: document.getElementById('selection-quickbar-lock-label'),
    selectionQuickbarBind: document.getElementById('selection-quickbar-bind'),
    selectionQuickbarBindIcon: document.getElementById('selection-quickbar-bind-icon'),
    selectionQuickbarBindLabel: document.getElementById('selection-quickbar-bind-label'),
    userBtn: document.getElementById('user-btn'),
    userAvatar: document.getElementById('user-avatar'),
    userChipName: document.getElementById('user-chip-name'),
    userModal: document.getElementById('user-modal'),
    userClose: document.getElementById('user-close'),
    userModalTitle: document.getElementById('user-modal-title'),
    userModalCopy: document.getElementById('user-modal-copy'),
    userCountLabel: document.getElementById('user-count-label'),
    userList: document.getElementById('user-list'),
    userLegacyNote: document.getElementById('user-legacy-note'),
    userCreateForm: document.getElementById('user-create-form'),
    userNameInput: document.getElementById('user-name-input'),
    userError: document.getElementById('user-error'),
    helpModal: document.getElementById('help-modal'),
    helpClose: document.getElementById('help-close'),
    helpDone: document.getElementById('help-done'),
    linkModal: document.getElementById('link-modal'),
    linkModalTitle: document.getElementById('link-modal-title'),
    linkModalCopy: document.getElementById('link-modal-copy'),
    linkUrlInput: document.getElementById('link-url-input'),
    linkLabelInput: document.getElementById('link-label-input'),
    linkPasteBtn: document.getElementById('link-paste-btn'),
    linkConfirm: document.getElementById('link-confirm'),
    linkCancel: document.getElementById('link-cancel'),
    linkClose: document.getElementById('link-close'),
    linkError: document.getElementById('link-error'),
    linkNote: document.getElementById('link-note'),
    linkModalContext: null,
    markdownModal: document.getElementById('markdown-modal'),
    markdownModalTitle: document.getElementById('markdown-modal-title'),
    markdownModalCopy: document.getElementById('markdown-modal-copy'),
    markdownToolbar: document.getElementById('markdown-toolbar'),
    markdownSourceInput: document.getElementById('markdown-source-input'),
    markdownConfirm: document.getElementById('markdown-confirm'),
    markdownCancel: document.getElementById('markdown-cancel'),
    markdownClose: document.getElementById('markdown-close'),
    markdownError: document.getElementById('markdown-error'),
    markdownModalContext: null,
    commentModal: document.getElementById('comment-modal'),
    commentModalTitle: document.getElementById('comment-modal-title'),
    commentModalCopy: document.getElementById('comment-modal-copy'),
    commentModalTarget: document.getElementById('comment-modal-target'),
    commentTextInput: document.getElementById('comment-text-input'),
    commentConfirm: document.getElementById('comment-confirm'),
    commentCancel: document.getElementById('comment-cancel'),
    commentClose: document.getElementById('comment-close'),
    commentDelete: document.getElementById('comment-delete'),
    commentError: document.getElementById('comment-error'),
    commentModalContext: null,
    expandedCommentGroupKey: null,
    commentExpandAnimation: null,
    todoModal: document.getElementById('todo-modal'),
    todoModalTitle: document.getElementById('todo-modal-title'),
    todoModalCopy: document.getElementById('todo-modal-copy'),
    todoTitleInput: document.getElementById('todo-title-input'),
    todoItemsInput: document.getElementById('todo-items-input'),
    todoConfirm: document.getElementById('todo-confirm'),
    todoCancel: document.getElementById('todo-cancel'),
    todoClose: document.getElementById('todo-close'),
    todoError: document.getElementById('todo-error'),
    todoModalContext: null,
    connectorShapesModal: document.getElementById('connector-shapes-modal'),
    connectorShapesList: document.getElementById('connector-shapes-list'),
    connectorShapesError: document.getElementById('connector-shapes-error'),
    connectorShapesReset: document.getElementById('connector-shapes-reset'),
    connectorShapesSave: document.getElementById('connector-shapes-save'),
    connectorShapesCancel: document.getElementById('connector-shapes-cancel'),
    connectorShapesClose: document.getElementById('connector-shapes-close'),
    emptyState: document.getElementById('empty-state'),
    zoomIn: document.getElementById('zoom-in'),
    zoomOut: document.getElementById('zoom-out'),
    zoomFit: document.getElementById('zoom-fit'),
    zoomLabel: document.getElementById('zoom-label'),
    saveStatus: document.getElementById('save-status'),
    toast: document.getElementById('toast'),
    editor: null,
    editorToggle: null
  };
  app.connectorShapeIds = readConnectorShapeIds();
}

function normalizeConnectorShapeIds(ids) {
  const selected = new Set((Array.isArray(ids) ? ids : []).filter((id) => SHAPE_DEFS[id]));
  const ordered = SHAPE_ORDER.filter((id) => selected.has(id));
  if (ordered.length) return ordered;
  return DEFAULT_CONNECTOR_SHAPE_IDS.filter((id) => SHAPE_DEFS[id]);
}

function readConnectorShapeIds() {
  try {
    const raw = localStorage.getItem(CONNECTOR_SHAPES_KEY);
    return normalizeConnectorShapeIds(raw ? JSON.parse(raw) : []);
  } catch (error) {
    return normalizeConnectorShapeIds([]);
  }
}

function writeConnectorShapeIds(ids) {
  try {
    localStorage.setItem(CONNECTOR_SHAPES_KEY, JSON.stringify(normalizeConnectorShapeIds(ids)));
  } catch (error) {
    /* Storage may be unavailable; the current session still keeps the choice. */
  }
}

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((element) => {
    if (element.dataset.iconReady === '1') return;
    const size = Number(element.dataset.size) || 18;
    element.innerHTML = icon(element.dataset.icon, size);
    element.dataset.iconReady = '1';
  });
}

function showToast(message, duration = 2200) {
  if (!app.toast) return;
  if (toastTimer) clearTimeout(toastTimer);
  app.toast.textContent = message;
  app.toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toastTimer = null;
    app.toast.classList.remove('show');
  }, duration);
}

/* ---------- Tool rail & shape flyout ---------- */

function renderToolRail() {
  if (!app.toolRail) return;
  const parts = [];
  TOOL_GROUPS.forEach((group, groupIndex) => {
    if (groupIndex > 0) parts.push('<div class="tool-sep" aria-hidden="true"></div>');
    group.forEach((name) => {
      const def = TOOLS[name];
      parts.push(`<button class="tool-btn" type="button" data-tool="${name}" data-tip="${escapeAttr(`${def.label}  ${def.shortcut}`)}" aria-label="${escapeAttr(`${def.label}（${def.shortcut}）`)}" aria-pressed="false">${icon(def.icon, 19)}</button>`);
    });
  });
  app.toolRail.innerHTML = parts.join('');
  updateToolRailState();
}

function updateToolRailState() {
  if (!app.toolRail) return;
  app.toolRail.querySelectorAll('.tool-btn').forEach((button) => {
    const active = button.dataset.tool === state.tool;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (button.dataset.tool === 'shape') {
      button.setAttribute('aria-expanded', isShapeFlyoutOpen() ? 'true' : 'false');
    } else if (button.dataset.tool === 'table') {
      button.setAttribute('aria-expanded', isTableFlyoutOpen() ? 'true' : 'false');
    }
  });
}

function shapeFlyoutMarkup({ title = '形状', desc = '点选后在画布拖出' } = {}) {
  const current = state.toolSettings.shape.shape;
  const groups = SHAPE_GROUPS.map(
    (group) => `<div class="shape-group">
      <div class="shape-group-head"><span>${escapeHTML(group.title)}</span><span>${escapeHTML(group.hint)}</span></div>
      <div class="shape-grid">${group.items.map((shape) => `<button type="button" class="shape-opt${current === shape ? ' active' : ''}" data-shape="${shape}" title="${escapeAttr(SHAPE_DEFS[shape].name)}"><span class="shape-preview">${shapePreviewSVG(shape)}</span><span>${escapeHTML(SHAPE_DEFS[shape].name)}</span></button>`).join('')}</div>
    </div>`
  ).join('');
  return `<div class="flyout-head"><span class="flyout-title">${escapeHTML(title)}</span><span class="flyout-desc">${escapeHTML(desc)}</span></div>${groups}`;
}

function isShapeFlyoutOpen() {
  return Boolean(app.shapeFlyout && !app.shapeFlyout.hidden);
}

function refreshShapeFlyout() {
  if (!app.shapeFlyout) return;
  app.shapeFlyout.innerHTML = shapeFlyoutMarkup();
  if (isShapeFlyoutOpen()) positionShapeFlyout();
}

function positionShapeFlyout() {
  if (!app.shapeFlyout || !app.toolRail) return;
  const shapeButton = app.toolRail.querySelector('[data-tool="shape"]');
  if (!shapeButton) return;
  const wrapRect = app.canvasWrap.getBoundingClientRect();
  const buttonRect = shapeButton.getBoundingClientRect();
  const flyoutHeight = app.shapeFlyout.offsetHeight || 280;
  const maxTop = wrapRect.height - flyoutHeight - 16;
  const wanted = buttonRect.top - wrapRect.top - 10;
  const top = Math.max(16, Math.min(wanted, Math.max(16, maxTop)));
  app.shapeFlyout.style.top = `${top}px`;
}

function openShapeFlyout() {
  closeTableFlyout();
  closeFileMenu();
  closeBoardLibraryMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  app.shapeFlyout.hidden = false;
  refreshShapeFlyout();
  app.shapeFlyout.scrollTop = 0;
  positionShapeFlyout();
  updateToolRailState();
}

function closeShapeFlyout() {
  if (!isShapeFlyoutOpen()) return;
  app.shapeFlyout.hidden = true;
  updateToolRailState();
}

function tablePickerMarkup() {
  const cells = [];
  for (let row = 1; row <= TABLE_PICKER_MAX_ROWS; row += 1) {
    for (let col = 1; col <= TABLE_PICKER_MAX_COLS; col += 1) {
      cells.push(`<button type="button" class="table-picker-cell" data-table-row="${row}" data-table-col="${col}" aria-label="${row} 行 ${col} 列" aria-selected="false"></button>`);
    }
  }
  return `<div class="flyout-head"><span class="flyout-title">表格</span><span class="flyout-desc table-picker-label">拖动选择行列</span></div>
    <div class="table-picker-grid" role="grid" aria-label="选择表格行列数">${cells.join('')}</div>
    <p class="table-picker-hint">按住拖动选择行列，松开后创建表格</p>`;
}

function isTableFlyoutOpen() {
  return Boolean(app.tableFlyout && !app.tableFlyout.hidden);
}

function setTablePickerPreview(rows, cols) {
  if (!app.tableFlyout) return;
  const safeRows = clamp(Math.round(Number(rows) || 1), 1, TABLE_PICKER_MAX_ROWS);
  const safeCols = clamp(Math.round(Number(cols) || 1), 1, TABLE_PICKER_MAX_COLS);
  app.tablePicker = app.tablePicker || { dragging: false, pointerId: null };
  app.tablePicker.rows = safeRows;
  app.tablePicker.cols = safeCols;
  const label = app.tableFlyout.querySelector('.table-picker-label');
  if (label) label.textContent = `${safeRows} 行 × ${safeCols} 列`;
  app.tableFlyout.querySelectorAll('.table-picker-cell').forEach((cell) => {
    const active = Number(cell.dataset.tableRow) <= safeRows && Number(cell.dataset.tableCol) <= safeCols;
    cell.classList.toggle('active', active);
    cell.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

function positionTableFlyout() {
  if (!app.tableFlyout || !app.toolRail) return;
  const tableButton = app.toolRail.querySelector('[data-tool="table"]');
  if (!tableButton) return;
  const wrapRect = app.canvasWrap.getBoundingClientRect();
  const buttonRect = tableButton.getBoundingClientRect();
  const flyoutHeight = app.tableFlyout.offsetHeight || 240;
  const maxTop = wrapRect.height - flyoutHeight - 16;
  const wanted = buttonRect.top - wrapRect.top - 10;
  app.tableFlyout.style.top = `${Math.max(16, Math.min(wanted, Math.max(16, maxTop)))}px`;
}

function openTableFlyout() {
  if (!app.tableFlyout) return;
  if (app.tablePlacement) cancelTablePlacement({ render: true });
  closeShapeFlyout();
  closeFileMenu();
  closeBoardLibraryMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  app.tableFlyout.innerHTML = tablePickerMarkup();
  app.tableFlyout.hidden = false;
  app.tableFlyout.scrollTop = 0;
  app.tablePicker = { rows: 1, cols: 1, dragging: false, pointerId: null };
  setTablePickerPreview(1, 1);
  positionTableFlyout();
  updateToolRailState();
}

function closeTableFlyout() {
  if (!app.tableFlyout) return;
  const wasOpen = !app.tableFlyout.hidden;
  app.tableFlyout.hidden = true;
  if (app.tablePicker) {
    app.tablePicker.dragging = false;
    app.tablePicker.pointerId = null;
  }
  if (wasOpen) updateToolRailState();
}

function tablePlacementCenter(table, clientX, clientY) {
  const world = screenToWorld(clientX, clientY);
  const { w, h } = canvasViewportSize();
  const topLeft = localToWorld(76, 16);
  const bottomRight = localToWorld(Math.max(92, w - 16), Math.max(32, h - 20));
  let x = world.x;
  let y = world.y;
  const minX = topLeft.x + table.w / 2;
  const maxX = bottomRight.x - table.w / 2;
  const minY = topLeft.y + table.h / 2;
  const maxY = bottomRight.y - table.h / 2;
  x = minX <= maxX ? clamp(x, minX, maxX) : (minX + maxX) / 2;
  y = minY <= maxY ? clamp(y, minY, maxY) : (minY + maxY) / 2;
  return { x, y };
}

function createTableFromPicker(rows, cols, clientX, clientY) {
  const safeRows = clamp(Math.round(Number(rows) || 1), 1, TABLE_PICKER_MAX_ROWS);
  const safeCols = clamp(Math.round(Number(cols) || 1), 1, TABLE_PICKER_MAX_COLS);
  const width = clamp(safeCols * 160, 240, 1200);
  const height = clamp(safeRows * 62, 90, 620);
  const table = createTableElement(0, 0, width, height, safeRows, safeCols);
  const center = Number.isFinite(clientX) && Number.isFinite(clientY)
    ? tablePlacementCenter(table, clientX, clientY)
    : viewportCenterWorld();
  table.x = center.x - width / 2;
  table.y = center.y - height / 2;
  state.elements.push(table);
  state.selectedIds = [];
  state.activeMind = null;
  state.editing = null;
  state.tool = 'table';
  if (app.svg) app.svg.dataset.tool = 'table';
  app.tablePlacement = { id: table.id, rows: safeRows, cols: safeCols };
  closeTableFlyout();
  renderAll();
  syncBoardChrome();
  renderInspector();
}

function updateTablePlacementPosition(clientX, clientY) {
  if (!app.tablePlacement) return false;
  const table = getElement(app.tablePlacement.id);
  if (!table) {
    app.tablePlacement = null;
    return false;
  }
  const rect = app.svg.getBoundingClientRect();
  if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return false;
  const center = tablePlacementCenter(table, clientX, clientY);
  table.x = center.x - table.w / 2;
  table.y = center.y - table.h / 2;
  renderCanvas();
  renderOverlay();
  return true;
}

function cancelTablePlacement({ render = true, switchToSelect = false } = {}) {
  const placement = app.tablePlacement;
  if (!placement) return false;
  app.tablePlacement = null;
  removeElementsDeep([placement.id]);
  state.selectedIds = state.selectedIds.filter((id) => id !== placement.id);
  if (switchToSelect) {
    state.tool = 'select';
    if (app.svg) app.svg.dataset.tool = 'select';
  }
  if (render) {
    renderAll();
    syncBoardChrome();
    renderInspector();
  }
  return true;
}

function placePendingTable(clientX, clientY) {
  const placement = app.tablePlacement;
  if (!placement) return false;
  const table = getElement(placement.id);
  if (!table) {
    app.tablePlacement = null;
    return false;
  }
  const center = tablePlacementCenter(table, clientX, clientY);
  table.x = center.x - table.w / 2;
  table.y = center.y - table.h / 2;
  app.tablePlacement = null;
  state.tool = 'select';
  state.selectedIds = [table.id];
  state.activeMind = null;
  state.editing = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  showToast(`已放置 ${table.rows} 行 × ${table.cols} 列表格`);
  return true;
}

function tablePickerCellAt(clientX, clientY) {
  if (!app.tableFlyout) return null;
  const element = document.elementFromPoint(clientX, clientY);
  const cell = element && element.closest && element.closest('.table-picker-cell');
  return cell && app.tableFlyout.contains(cell) ? cell : null;
}

function handleTablePickerPointerMove(event) {
  const picker = app.tablePicker;
  if (!picker || !picker.dragging || event.pointerId !== picker.pointerId) return;
  const cell = tablePickerCellAt(event.clientX, event.clientY);
  if (cell) setTablePickerPreview(Number(cell.dataset.tableRow), Number(cell.dataset.tableCol));
}

function handleTablePickerPointerUp(event) {
  const picker = app.tablePicker;
  if (!picker || !picker.dragging || event.pointerId !== picker.pointerId) return;
  picker.dragging = false;
  picker.pointerId = null;
  createTableFromPicker(picker.rows, picker.cols, event.clientX, event.clientY);
}

/* ---------- Shape context menu ---------- */

function closeShapeContextMenu() {
  if (!app.contextMenu) return;
  app.contextMenu.hidden = true;
  app.contextMenuElementId = null;
  app.contextMenuNodeId = null;
}

function closeCommentMenu() {
  if (!app.commentMenu) return;
  app.commentMenu.hidden = true;
  app.commentMenuContext = null;
}

function openCommentMenu(commentIds, clientX, clientY) {
  if (!app.commentMenu || !commentIds || !commentIds.length) return;
  closeShapeContextMenu();
  closeCanvasCreateMenus();
  app.commentMenuContext = { commentIds: [...commentIds] };
  if (app.commentMenuDeleteLabel) {
    app.commentMenuDeleteLabel.textContent = commentIds.length > 1
      ? `删除全部 ${commentIds.length} 条批注`
      : '删除批注';
  }
  app.commentMenu.hidden = false;
  app.commentMenu.style.left = '0px';
  app.commentMenu.style.top = '0px';
  const width = app.commentMenu.offsetWidth || 190;
  const height = app.commentMenu.offsetHeight || 44;
  const margin = 8;
  app.commentMenu.style.left = `${Math.round(clamp(clientX, margin, Math.max(margin, window.innerWidth - width - margin)))}px`;
  app.commentMenu.style.top = `${Math.round(clamp(clientY, margin, Math.max(margin, window.innerHeight - height - margin)))}px`;
}

function openShapeContextMenu(element, clientX, clientY, nodeId = null) {
  if (!app.contextMenu || !element) return;
  closeCommentMenu();
  closeCanvasCreateMenus();
  app.contextMenuElementId = element.id;
  app.contextMenuNodeId = nodeId;

  const index = state.elements.indexOf(element);
  const lastIndex = state.elements.length - 1;
  const selected = getSelectedElements();
  const isShape = element.type === 'shape';
  const disable = (action, disabled) => {
    const button = app.contextMenu.querySelector(`[data-context-act="${action}"]`);
    if (button) button.disabled = disabled;
  };
  const setHidden = (action, hidden) => {
    const button = app.contextMenu.querySelector(`[data-context-act="${action}"]`);
    if (button) button.hidden = hidden;
  };
  const setHint = (action, text) => {
    const hint = app.contextMenu.querySelector(`[data-context-hint="${action}"]`);
    if (hint) hint.textContent = text;
  };
  const upInfo = selected.length === 1 ? elementLayerMoveInfo(element, 1) : null;
  const downInfo = selected.length === 1 ? elementLayerMoveInfo(element, -1) : null;
  const layerCaption = app.contextMenu.querySelector('#context-layer-caption');
  setHidden('edit', !isShape);
  setHidden('up', false);
  setHidden('down', false);
  disable('edit', selected.length !== 1);
  disable('up', selected.length !== 1 || !upInfo.target);
  disable('down', selected.length !== 1 || !downInfo.target);
  disable('front', selected.length === 1 && index >= lastIndex);
  disable('back', selected.length === 1 && index <= 0);
  if (layerCaption) {
    if (selected.length !== 1) {
      layerCaption.hidden = false;
      layerCaption.textContent = '仅单个对象可移动层级';
    } else {
      const label = upInfo.mode === 'overlap' ? '重叠层' : '全局层';
      layerCaption.hidden = false;
      layerCaption.textContent = `${label} ${upInfo.position} / ${upInfo.total}（自下而上）`;
    }
  }
  if (selected.length !== 1) {
    setHint('up', '仅单个对象');
    setHint('down', '仅单个对象');
  } else {
    setHint('up', upInfo.target ? `越过 ${elementLayerName(upInfo.target)}` : upInfo.mode === 'overlap' ? '上方无重叠' : '上方无对象');
    setHint('down', downInfo.target ? `越过 ${elementLayerName(downInfo.target)}` : downInfo.mode === 'overlap' ? '下方无重叠' : '下方无对象');
  }

  app.contextMenu.hidden = false;
  app.contextMenu.style.left = '0px';
  app.contextMenu.style.top = '0px';
  app.contextMenu.scrollTop = 0;
  const width = app.contextMenu.offsetWidth || 232;
  const height = app.contextMenu.offsetHeight || 310;
  const margin = 8;
  const maxLeft = Math.max(margin, window.innerWidth - width - margin);
  const maxTop = Math.max(margin, window.innerHeight - height - margin);
  app.contextMenu.style.left = `${Math.round(clamp(clientX, margin, maxLeft))}px`;
  app.contextMenu.style.top = `${Math.round(clamp(clientY, margin, maxTop))}px`;
}

function onCanvasContextMenu(event) {
  const commentRow = event.target.closest?.('[data-comment-row]');
  const commentCard = event.target.closest?.('[data-comment-card]');
  const commentBadge = event.target.closest?.('[data-comment-badge]');
  const commentNode = commentRow || commentCard || commentBadge;
  if (
    commentNode &&
    ((app.world && app.world.contains(commentNode)) || (app.commentLayer && app.commentLayer.contains(commentNode)))
  ) {
    event.preventDefault();
    if (commentRow) {
      openCommentMenu([commentRow.getAttribute('data-comment-id')], event.clientX, event.clientY);
    } else {
      const owner = commentCard || commentBadge;
      const group = getCommentGroupByKey(owner.getAttribute('data-comment-group-key'));
      if (group) openCommentMenu(group.comments.map((comment) => comment.id), event.clientX, event.clientY);
    }
    return;
  }
  const group = event.target.closest?.('.el[data-id]');
  const element = group && app.world && app.world.contains(group) ? getElement(group.dataset.id) : null;
  if (!element) {
    if (!event.target.closest?.('#overlay')) {
      event.preventDefault();
      if (state.editing) finishEditing(true);
      closeShapeContextMenu();
      closeFileMenu();
      closeBoardLibraryMenu();
      closeShapeFlyout();
      closeCommentMenu();
      openCanvasContextMenu(screenToWorld(event.clientX, event.clientY), event.clientX, event.clientY);
      return;
    }
    closeShapeContextMenu();
    return;
  }

  event.preventDefault();
  if (state.editing) finishEditing(true);
  closeCanvasCreateMenus();
  closeShapeContextMenu();
  let nodeId = null;
  if (element.type === 'mindmap') {
    const nodeGroup = event.target.closest?.('[data-node-id]');
    nodeId = nodeGroup && group.contains(nodeGroup)
      ? nodeGroup.getAttribute('data-node-id')
      : resolveMindCommentNodeId(element, null, screenToWorld(event.clientX, event.clientY));
  }
  if (!state.selectedIds.includes(element.id) || state.selectedIds.length <= 1) {
    state.selectedIds = [element.id];
  }
  state.activeMind = null;

  if (state.tool !== 'select') {
    switchTool('select', { preserveSelection: true });
  } else {
    closeFileMenu();
    closeShapeFlyout();
  }

  if (app.svg) app.svg.focus({ preventScroll: true });
  syncBoardChrome();
  renderOverlay();
  renderInspector();
  openShapeContextMenu(element, event.clientX, event.clientY, nodeId);
}

function onShapeContextMenuClick(event) {
  const button = event.target.closest?.('[data-context-act]');
  if (!button || !app.contextMenu.contains(button) || button.disabled) return;
  const element = getElement(app.contextMenuElementId);
  if (!element) {
    closeShapeContextMenu();
    return;
  }
  const contextNodeId = app.contextMenuNodeId;

  event.preventDefault();
  closeShapeContextMenu();
  if (!state.selectedIds.includes(element.id)) {
    state.selectedIds = [element.id];
    state.activeMind = null;
  }

  switch (button.dataset.contextAct) {
    case 'edit':
      if (element.type !== 'shape') break;
      beginEditing({ elementId: element.id, kind: 'shape' });
      break;
    case 'annotate':
      {
        const targetBounds = element.type === 'mindmap' && contextNodeId
          ? getMindNodeBounds(element, contextNodeId) || boundsOf(element)
          : boundsOf(element);
      openCommentModal({
        mode: 'create',
        targetId: element.id,
        targetNodeId: contextNodeId,
        world: rectCenter(targetBounds)
      });
      }
      break;
    case 'duplicate':
      duplicateSelection();
      break;
    case 'copy':
      copySelection();
      break;
    case 'up':
      moveSelectionLayer(1);
      break;
    case 'down':
      moveSelectionLayer(-1);
      break;
    case 'front':
      bringToFront();
      break;
    case 'back':
      sendToBack();
      break;
    case 'delete':
      deleteSelection();
      break;
    default:
      break;
  }
}

function onCommentMenuClick(event) {
  const button = event.target.closest?.('[data-comment-menu-act]');
  if (!button || !app.commentMenu.contains(button) || button.disabled) return;
  event.preventDefault();
  const context = app.commentMenuContext;
  const commentIds = context ? [...context.commentIds] : [];
  closeCommentMenu();
  if (commentIds.length) removeComments(commentIds);
}

function closeCanvasContextMenu() {
  if (!app.canvasMenu) return;
  app.canvasMenu.hidden = true;
  app.canvasMenuContext = null;
}

function closeCanvasShapePicker() {
  if (!app.canvasShapePicker) return;
  app.canvasShapePicker.hidden = true;
  app.canvasShapePickerContext = null;
}

function closeCanvasCreateMenus() {
  closeCanvasContextMenu();
  closeCanvasShapePicker();
}

function openCanvasContextMenu(world, clientX, clientY) {
  if (!app.canvasMenu) return;
  closeShapeContextMenu();
  closeCommentMenu();
  closeBoardLibraryMenu();
  closeFileMenu();
  closeShapeFlyout();
  closeCanvasShapePicker();
  app.canvasMenuContext = { world, clientX, clientY };
  app.canvasMenu.hidden = false;
  app.canvasMenu.style.left = '0px';
  app.canvasMenu.style.top = '0px';
  app.canvasMenu.scrollTop = 0;
  const width = app.canvasMenu.offsetWidth || 232;
  const height = app.canvasMenu.offsetHeight || 360;
  const margin = 8;
  app.canvasMenu.style.left = `${Math.round(clamp(clientX, margin, Math.max(margin, window.innerWidth - width - margin)))}px`;
  app.canvasMenu.style.top = `${Math.round(clamp(clientY, margin, Math.max(margin, window.innerHeight - height - margin)))}px`;
}

function positionCanvasShapePicker(context) {
  const wrapRect = app.canvasWrap.getBoundingClientRect();
  const width = app.canvasShapePicker.offsetWidth || 254;
  const height = app.canvasShapePicker.offsetHeight || 380;
  const margin = 8;
  const wantedLeft = context.clientX - wrapRect.left + 10;
  const wantedTop = context.clientY - wrapRect.top + 10;
  app.canvasShapePicker.style.left = `${Math.round(clamp(wantedLeft, margin, Math.max(margin, wrapRect.width - width - margin)))}px`;
  app.canvasShapePicker.style.top = `${Math.round(clamp(wantedTop, margin, Math.max(margin, wrapRect.height - height - margin)))}px`;
}

function openCanvasShapePicker(context) {
  if (!app.canvasShapePicker || !context) return;
  closeCanvasShapePicker();
  closeShapeFlyout();
  closeFileMenu();
  closeBoardLibraryMenu();
  closeShapeContextMenu();
  closeCommentMenu();
  app.canvasShapePickerContext = context;
  app.canvasShapePicker.innerHTML = shapeFlyoutMarkup({
    title: '新建形状',
    desc: '点选后在当前位置创建'
  });
  app.canvasShapePicker.hidden = false;
  app.canvasShapePicker.scrollTop = 0;
  positionCanvasShapePicker(context);
}

function placeCanvasElement(element) {
  if (!element) return;
  state.elements.push(element);
  state.tool = 'select';
  state.selectedIds = [element.id];
  state.activeMind = null;
  state.editing = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  revealWorldRect(boundsOf(element), { left: 92, right: 56, top: 36, bottom: 72 });
}

function createShapeFromCanvasMenu(shape, world) {
  if (!SHAPE_DEFS[shape]) return;
  state.toolSettings.shape.shape = shape;
  const [width, height] = SHAPE_DEFAULT_SIZES[shape] || SHAPE_DEFAULT_SIZES.process;
  placeCanvasElement(createShapeElement(shape, world.x - width / 2, world.y - height / 2, width, height));
}

function createCanvasElementAt(kind, world) {
  switch (kind) {
    case 'text':
      beginTextCreation(world);
      break;
    case 'line': {
      const halfLength = 90;
      placeCanvasElement(createLineElement(
        { x: world.x - halfLength, y: world.y },
        { x: world.x + halfLength, y: world.y }
      ));
      break;
    }
    case 'mindmap':
      beginMindmapCreation(world);
      break;
    case 'table': {
      const width = TABLE_DEFAULT_SIZE.width;
      const height = TABLE_DEFAULT_SIZE.height;
      placeCanvasElement(createTableElement(world.x - width / 2, world.y - height / 2, width, height));
      break;
    }
    case 'todo':
      openTodoModal({ mode: 'create', world });
      break;
    case 'markdown':
      openMarkdownModal({ mode: 'insert', world });
      break;
    case 'filelink':
      openLinkModal({ mode: 'insert', world });
      break;
    case 'comment':
      openCommentModal({ mode: 'create', targetId: null, world });
      break;
    default:
      break;
  }
}

function onCanvasContextMenuClick(event) {
  const button = event.target.closest?.('[data-canvas-create]');
  if (!button || !app.canvasMenu.contains(button) || button.disabled) return;
  const context = app.canvasMenuContext;
  if (!context) return;
  event.preventDefault();
  const kind = button.getAttribute('data-canvas-create');
  if (kind === 'shape') {
    closeCanvasContextMenu();
    openCanvasShapePicker(context);
    return;
  }
  closeCanvasContextMenu();
  createCanvasElementAt(kind, context.world);
}

function onCanvasShapePickerClick(event) {
  const option = event.target.closest?.('[data-shape]');
  if (!option || !app.canvasShapePicker.contains(option)) return;
  const context = app.canvasShapePickerContext;
  if (!context) return;
  event.preventDefault();
  closeCanvasShapePicker();
  createShapeFromCanvasMenu(option.getAttribute('data-shape'), context.world);
}

/* ---------- Chrome sync ---------- */

function updateHistoryButtons() {
  if (app.undoBtn) app.undoBtn.disabled = historyIndex <= 0;
  if (app.redoBtn) app.redoBtn.disabled = historyIndex >= history.length - 1;
}

function updateHint() {
  if (!app.hintBar) return;
  const selected = getSelectedElements();
  let hint = TOOL_HINTS[state.tool] || '';
  if (app.tablePlacement) hint = '移动鼠标调整位置 · 点击画布放置 · Esc 取消';
  if (state.tool === 'select') {
    if (selected.length > 1) {
      hint = `已选择 ${selected.length} 个对象 · 拖动移动 · Delete 删除`;
    } else if (selected.length === 1) {
      const element = selected[0];
      if (element.type === 'mindmap' && state.activeMind) {
        hint = '双击修改主题 · Tab 添加子主题 · Enter 添加同级';
      } else if (element.type === 'mindmap') {
        hint = '点击一个主题开始扩展 · Tab 添加子主题';
      } else if (element.type === 'line') {
        hint = '拖动白色圆点调整端点 · Delete 删除';
      } else if (element.type === 'table') {
        hint = '双击单元格编辑 · Tab 跳到下一格';
      } else if (element.type === 'filelink') {
        hint = '双击打开链接 · 拖动调整位置';
      } else if (element.type === 'markdown') {
        hint = '双击编辑 Markdown · 拖动调整宽度';
      } else if (element.type === 'shape' && FLOW_SUCCESSOR_SHAPES.has(element.shape)) {
        hint = '双击编辑文字 · 右键更多操作 · 右下角按钮添加后续流程';
      } else if (element.type === 'shape') {
        hint = '双击编辑文字 · 右键更多操作 · 拖动控制点缩放';
      } else if (element.type === 'text') {
        hint = '双击编辑文字 · 拖动控制点缩放';
      } else if (element.type === 'ink') {
        hint = '拖动控制点缩放笔触 · Delete 删除';
      }
      if (element.type !== 'line') hint = `${hint} · 侧边圆点拖出连线`;
    }
  }
  const next = `<span>${escapeHTML(hint)}</span>`;
  if (app.hintBar.innerHTML !== next) app.hintBar.innerHTML = next;
}

function selectionCommonGroupId(selected = getSelectedElements()) {
  if (!selected.length) return null;
  const groupId = selected[0].groupId;
  if (!groupId) return null;
  return selected.every((element) => element.groupId === groupId) ? groupId : null;
}

function boundGroupMembers(groupId) {
  if (!groupId) return [];
  return state.elements.filter((element) => element.groupId === groupId);
}

function selectionMovementElements(selected = getSelectedElements()) {
  const ids = new Set(selected.map((element) => element.id));
  const groupIds = new Set(selected.map((element) => element.groupId).filter(Boolean));
  if (groupIds.size) {
    for (const element of state.elements) {
      if (element.groupId && groupIds.has(element.groupId)) ids.add(element.id);
    }
  }
  return state.elements.filter((element) => ids.has(element.id) && !element.locked);
}

function setElementsLocked(elements, locked, message = '') {
  const targets = elements.filter(Boolean);
  if (!targets.length) return false;
  let changed = false;
  for (const element of targets) {
    if (Boolean(element.locked) === Boolean(locked)) continue;
    element.locked = Boolean(locked);
    changed = true;
  }
  if (!changed) {
    if (message) showToast(message);
    return false;
  }
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  if (message) showToast(message);
  return true;
}

function setSelectionLocked(locked) {
  const selected = getSelectedElements();
  if (!selected.length) return;
  setElementsLocked(selected, locked, locked ? `已锁定 ${selected.length} 个对象` : `已解锁 ${selected.length} 个对象`);
}

function setElementLocked(elementId, locked) {
  const element = getElement(elementId);
  if (!element || Boolean(element.locked) === Boolean(locked)) return;
  setElementsLocked([element], locked, locked ? '已锁定 1 个对象' : '已解锁 1 个对象');
}

function setGroupLocked(groupId, locked) {
  const members = boundGroupMembers(groupId);
  if (!members.length) return;
  setElementsLocked(members, locked, `${locked ? '已锁定' : '已解锁'}整组 ${members.length} 个对象`);
}

function unlockAllLockedElements() {
  const members = state.elements.filter((element) => element.locked);
  if (!members.length) return;
  setElementsLocked(members, false, `已解锁 ${members.length} 个锁定对象`);
}

function unbindGroupMember(elementId) {
  const element = getElement(elementId);
  if (!element || !element.groupId) return;
  const groupId = element.groupId;
  element.groupId = null;
  const remaining = boundGroupMembers(groupId);
  if (remaining.length === 1) remaining[0].groupId = null;
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  showToast(remaining.length <= 1 ? '已取消绑定，剩余对象不足两个，绑定已解散' : '已取消绑定 1 个对象');
}

function bindSelectedElements() {
  const selected = getSelectedElements();
  if (selected.length < 2) return;
  const groupId = uid('grp');
  for (const element of selected) element.groupId = groupId;
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  showToast(`已绑定 ${selected.length} 个对象`);
}

function ungroupSelectedGroup(groupId = selectionCommonGroupId()) {
  if (!groupId) return;
  const members = boundGroupMembers(groupId);
  if (!members.length) return;
  for (const element of members) element.groupId = null;
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  showToast('已解绑元素组');
}

function updateSelectionQuickbar() {
  if (!app.selectionQuickbar) return;
  const selected = getSelectedElements();
  const hide = state.tool !== 'select'
    || state.editing
    || selected.length < 2
    || (interaction && interaction.kind === 'marquee');
  if (hide) {
    app.selectionQuickbar.hidden = true;
    return;
  }
  const allLocked = selected.every((element) => element.locked);
  const groupId = selectionCommonGroupId(selected);
  app.selectionQuickbarCount.textContent = `已选 ${selected.length} 个对象`;
  app.selectionQuickbarLockIcon.innerHTML = icon(allLocked ? 'unlock' : 'lock', 15);
  app.selectionQuickbarLockLabel.textContent = allLocked ? '解锁' : '锁定';
  app.selectionQuickbarLock.title = allLocked ? '解锁所选对象' : '锁定所选对象，锁定后不能移动';
  app.selectionQuickbarBindIcon.innerHTML = icon('link', 15);
  app.selectionQuickbarBindLabel.textContent = groupId ? '解绑' : '绑定';
  app.selectionQuickbarBind.title = groupId ? '解绑当前元素组' : '绑定所选对象，让它们一起移动';
  app.selectionQuickbar.hidden = false;
  const bounds = selectionBounds(selected);
  if (!bounds) {
    app.selectionQuickbar.hidden = true;
    return;
  }
  const local = worldRectToLocal(bounds);
  const svgRect = app.svg.getBoundingClientRect();
  const width = app.selectionQuickbar.offsetWidth || 180;
  const height = app.selectionQuickbar.offsetHeight || 38;
  const margin = 8;
  const leftBound = svgRect.left + margin;
  const rightBound = svgRect.right - margin;
  const topBound = svgRect.top + margin;
  const bottomBound = svgRect.bottom - margin;
  const selectionLeft = svgRect.left + local.x;
  const selectionTop = svgRect.top + local.y;
  let left = selectionLeft + (local.w - width) / 2;
  let top = selectionTop - height - 12;
  if (top < topBound) top = selectionTop + local.h + 12;
  left = clamp(left, leftBound, Math.max(leftBound, rightBound - width));
  top = clamp(top, topBound, Math.max(topBound, bottomBound - height));
  app.selectionQuickbar.style.left = `${Math.round(left)}px`;
  app.selectionQuickbar.style.top = `${Math.round(top)}px`;
}

function onSelectionQuickbarClick(event) {
  const button = event.target.closest?.('[data-selection-act]');
  if (!button || !app.selectionQuickbar.contains(button) || button.disabled) return;
  event.preventDefault();
  if (button.getAttribute('data-selection-act') === 'lock') {
    const selected = getSelectedElements();
    if (!selected.length) return;
    setSelectionLocked(!selected.every((element) => element.locked));
    return;
  }
  const groupId = selectionCommonGroupId();
  if (groupId) ungroupSelectedGroup(groupId);
  else bindSelectedElements();
}

function syncBoardChrome() {
  if (!app.title) return;
  if (document.activeElement !== app.title) app.title.value = state.title;
  document.title = state.title ? `${state.title} · ${APP_NAME}` : `${APP_NAME} · 在线白板`;
  updateToolRailState();
  updateHint();
  updateHistoryButtons();
  if (app.svg) app.svg.dataset.tool = state.tool || 'select';
  if (state.tool !== 'shape' && isShapeFlyoutOpen()) closeShapeFlyout();
  else if (isShapeFlyoutOpen()) refreshShapeFlyout();
}

function switchTool(tool, options = {}) {
  if (!TOOLS[tool]) return false;
  if (state.editing) finishEditing(true);
  if (app.tablePlacement) cancelTablePlacement({ render: false });
  closeShapeContextMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  closeFileMenu();
  if (tool !== 'shape') closeShapeFlyout();
  if (tool !== 'table') closeTableFlyout();
  const preserveSelection = Boolean(options.preserveSelection);
  state.tool = tool;
  if (!preserveSelection && tool !== 'select') {
    clearSelection();
  }
  if (app.svg) app.svg.dataset.tool = tool;
  syncBoardChrome();
  renderOverlay();
  renderInspector();
  return true;
}

/* ---------- Viewport ---------- */

function canvasViewportSize() {
  const rect = app.canvasWrap.getBoundingClientRect();
  return { w: rect.width, h: rect.height };
}

function fitView({ save = true } = {}) {
  const { w, h } = canvasViewportSize();
  if (!w || !h) return;
  const bounds = unionBounds([
    contentBounds(),
    ...(Array.isArray(state.comments) ? state.comments : []).map((comment) => getCommentWindowBounds(comment))
  ]);
  if (!bounds) {
    state.view = { x: w <= 560 ? 64 : 96, y: 64, scale: 1 };
    applyViewport();
    if (save) scheduleSave();
    return;
  }
  const leftInset = w <= 560 ? 62 : 86;
  const rightInset = 68;
  const topInset = 22;
  const bottomInset = 64;
  const availableW = Math.max(120, w - leftInset - rightInset);
  const availableH = Math.max(120, h - topInset - bottomInset);
  const scale = clamp(Math.min(availableW / bounds.w, availableH / bounds.h), 0.2, 1.25);
  state.view = {
    x: leftInset + (availableW - bounds.w * scale) / 2 - bounds.x * scale,
    y: topInset + (availableH - bounds.h * scale) / 2 - bounds.y * scale,
    scale
  };
  applyViewport();
  if (save) scheduleSave();
}

function zoomAtPoint(localX, localY, nextScale) {
  const scale = clamp(nextScale, 0.2, 3);
  const world = localToWorld(localX, localY);
  state.view.x = localX - world.x * scale;
  state.view.y = localY - world.y * scale;
  state.view.scale = scale;
  applyViewport();
  scheduleSave();
}

function zoomBy(factor) {
  if (state.editing) finishEditing(true);
  const { w, h } = canvasViewportSize();
  zoomAtPoint(w / 2, h / 2, state.view.scale * factor);
}

function resetZoom() {
  if (state.editing) finishEditing(true);
  const { w, h } = canvasViewportSize();
  zoomAtPoint(w / 2, h / 2, 1);
}

function fitFromButton() {
  if (state.editing) finishEditing(true);
  fitView();
}

function handleWheel(event) {
  if (interaction) return;
  closeShapeContextMenu();
  if (state.editing) finishEditing(true);
  event.preventDefault();
  const rect = app.svg.getBoundingClientRect();
  const localX = event.clientX - rect.left;
  const localY = event.clientY - rect.top;

  if (event.ctrlKey || event.metaKey) {
    const factor = Math.exp(-event.deltaY * 0.0015);
    zoomAtPoint(localX, localY, state.view.scale * factor);
    return;
  }

  let dx = event.deltaX;
  let dy = event.deltaY;
  if (event.shiftKey && Math.abs(dx) < 0.01) {
    dx = dy;
    dy = 0;
  }
  state.view.x -= dx;
  state.view.y -= dy;
  applyViewport();
  scheduleSave();
}

function handleWindowResize() {
  closeShapeContextMenu();
  if (state.editing) finishEditing(true, { keepInspector: true });
  if (resizeFrame) cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = null;
    renderOverlay();
    updateBackground();
  });
}

/* ---------- File menu, help, inspector toggles ---------- */

function openFileMenu() {
  closeShapeFlyout();
  closeBoardLibraryMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  app.fileMenu.hidden = false;
  app.fileBtn.setAttribute('aria-expanded', 'true');
}

function closeFileMenu() {
  if (!app.fileMenu || app.fileMenu.hidden) return;
  app.fileMenu.hidden = true;
  app.fileBtn.setAttribute('aria-expanded', 'false');
}

function openHelpModal() {
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeShapeFlyout();
  app.helpModal.hidden = false;
  requestAnimationFrame(() => {
    if (app.helpClose) app.helpClose.focus({ preventScroll: true });
  });
}

function closeHelpModal() {
  if (!app.helpModal || app.helpModal.hidden) return;
  app.helpModal.hidden = true;
}

function toggleInspector(force) {
  const collapsedNow = app.root.classList.contains('inspector-collapsed');
  const next = typeof force === 'boolean' ? !force : !collapsedNow;
  app.root.classList.toggle('inspector-collapsed', next);
  app.inspectorToggle.setAttribute('aria-expanded', next ? 'false' : 'true');
  requestAnimationFrame(() => {
    renderOverlay();
    updateBackground();
  });
}

/* ---------- File links ---------- */

function viewportCenterWorld() {
  const { w, h } = canvasViewportSize();
  return localToWorld(w / 2, h / 2);
}

function setLinkError(message) {
  app.linkError.textContent = message;
  app.linkError.hidden = !message;
  if (message) app.linkUrlInput.focus({ preventScroll: true });
}

function openLinkInsertModal() {
  openLinkModal({ mode: 'insert', world: viewportCenterWorld() });
}

function openLinkModal(context) {
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeShapeFlyout();
  const isEdit = context.mode === 'edit';
  const element = isEdit ? getElement(context.elementId) : null;
  if (isEdit && (!element || element.type !== 'filelink')) return;

  app.linkModalContext = {
    mode: context.mode,
    world: context.world || null,
    elementId: context.elementId || null
  };
  app.linkModalTitle.textContent = isEdit ? '编辑文件链接' : '插入文件链接';
  app.linkModalCopy.textContent = isEdit
    ? '修改文件地址或显示名称，保存后立即生效。'
    : '粘贴本地文件路径或网页链接，插入后双击卡片即可打开。';
  app.linkUrlInput.value = element ? element.url : '';
  app.linkLabelInput.value = element ? element.label : '';
  app.linkConfirm.textContent = isEdit ? '保存' : '插入';
  app.linkNote.textContent =
    location.protocol === 'file:'
      ? '当前已通过本地文件方式打开白板，本地文件链接可以直接双击打开。'
      : '支持本地文件路径、file:// 链接、http(s) 链接。通过 http:// 预览服务访问时，浏览器通常会拦截网页到本地文件的跳转；这时会复制路径，直接打开 index.html 即可正常跳转。';
  setLinkError('');
  app.linkModal.hidden = false;
  requestAnimationFrame(() => {
    if (!app.linkModal || app.linkModal.hidden) return;
    app.linkUrlInput.focus({ preventScroll: true });
    if (isEdit) app.linkUrlInput.select();
  });
}

function closeLinkModal() {
  if (!app.linkModal || app.linkModal.hidden) return;
  app.linkModal.hidden = true;
  app.linkModalContext = null;
  setLinkError('');
  app.svg.focus({ preventScroll: true });
}

function submitLinkModal() {
  const context = app.linkModalContext;
  if (!context) return;
  const cleanedUrl = cleanFileLinkInput(app.linkUrlInput.value);
  if (!cleanedUrl) {
    setLinkError('请粘贴文件链接或本地文件路径。');
    return;
  }
  const href = normalizeFileLinkHref(cleanedUrl);
  if (!href) {
    setLinkError('链接格式不受支持，请使用本地路径、file://、http(s) 或 mailto 链接。');
    return;
  }
  const labelInput = app.linkLabelInput.value.trim();
  const label = (labelInput || fileLinkDefaultLabel(cleanedUrl)).slice(0, 120);

  if (context.mode === 'edit') {
    const element = getElement(context.elementId);
    if (!element || element.type !== 'filelink') {
      closeLinkModal();
      return;
    }
    element.url = cleanedUrl;
    element.label = label;
    closeLinkModal();
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
    return;
  }

  const element = createFileLinkElement(cleanedUrl, label, context.world || viewportCenterWorld());
  state.elements.push(element);
  state.selectedIds = [element.id];
  state.activeMind = null;
  state.tool = 'select';
  if (app.svg) app.svg.dataset.tool = 'select';
  closeLinkModal();
  renderAll();
  syncBoardChrome();
  pushHistory();
  revealWorldRect(boundsOf(element), { left: 92, right: 56, top: 36, bottom: 72 });
  renderInspector();
}

async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    /* fall through to the legacy copy command */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    area.remove();
    return copied;
  } catch (error) {
    return false;
  }
}

async function openFileLinkElement(element) {
  if (!element || element.type !== 'filelink') return;
  const href = normalizeFileLinkHref(element.url);
  if (!href) {
    showToast('无法打开：链接格式不受支持');
    return;
  }
  if (fileLinkIsLocal(href) && location.protocol !== 'file:') {
    const copied = await copyTextToClipboard(element.url);
    showToast(
      copied
        ? '浏览器会拦截网页打开本地文件，已复制路径，可粘贴到文件资源管理器打开。'
        : '浏览器会拦截网页打开本地文件，请直接打开 index.html 使用本地文件链接。',
      4600
    );
    return;
  }
  if (/^mailto:/i.test(href)) {
    window.location.href = href;
    return;
  }
  try {
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } catch (error) {
    showToast('无法打开该链接');
  }
}

function getSelectedFileLink() {
  const selected = getSelectedElements();
  return selected.length === 1 && selected[0].type === 'filelink' ? selected[0] : null;
}

function openSelectedFileLink() {
  const element = getSelectedFileLink();
  if (element) openFileLinkElement(element);
}

async function copySelectedFileLink() {
  const element = getSelectedFileLink();
  if (!element) return;
  const copied = await copyTextToClipboard(element.url);
  showToast(copied ? '已复制文件链接' : '复制失败，请手动选择文本复制');
}

function editSelectedFileLink() {
  const element = getSelectedFileLink();
  if (element) openLinkModal({ mode: 'edit', elementId: element.id });
}

async function handleLinkPaste() {
  try {
    const text = await navigator.clipboard.readText();
    if (!text) {
      showToast('剪贴板里没有文本');
      return;
    }
    app.linkUrlInput.value = text.trim();
    setLinkError('');
    app.linkUrlInput.focus({ preventScroll: true });
  } catch (error) {
    showToast('无法读取剪贴板，请在输入框中按 Ctrl+V 粘贴');
    app.linkUrlInput.focus({ preventScroll: true });
  }
}

/* ---------- Markdown cards ---------- */

function setMarkdownError(message) {
  app.markdownError.textContent = message;
  app.markdownError.hidden = !message;
  if (message) app.markdownSourceInput.focus({ preventScroll: true });
}

function openMarkdownInsertModal() {
  openMarkdownModal({ mode: 'insert' });
}

function openMarkdownEditModal(element) {
  if (!element || element.type !== 'markdown') return;
  openMarkdownModal({ mode: 'edit', elementId: element.id });
}

function openMarkdownModal(context) {
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeShapeFlyout();
  const isEdit = context.mode === 'edit';
  const element = isEdit ? getElement(context.elementId) : null;
  if (isEdit && (!element || element.type !== 'markdown')) return;

  app.markdownModalContext = {
    mode: context.mode,
    elementId: context.elementId || null,
    world: context.world || null
  };
  app.markdownModalTitle.textContent = isEdit ? '编辑 Markdown' : '插入 Markdown';
  app.markdownModalCopy.textContent = isEdit
    ? '修改后保存，卡片会按新的内容重新排版。'
    : '粘贴或输入 Markdown，插入后会渲染成画布卡片。';
  app.markdownSourceInput.value = element ? element.source : '';
  app.markdownConfirm.textContent = isEdit ? '保存' : '插入';
  setMarkdownError('');
  app.markdownModal.hidden = false;
  requestAnimationFrame(() => {
    if (!app.markdownModal || app.markdownModal.hidden) return;
    app.markdownSourceInput.focus({ preventScroll: true });
    app.markdownSourceInput.setSelectionRange(0, 0);
    app.markdownSourceInput.scrollTop = 0;
  });
}

function closeMarkdownModal() {
  if (!app.markdownModal || app.markdownModal.hidden) return;
  app.markdownModal.hidden = true;
  app.markdownModalContext = null;
  setMarkdownError('');
  app.svg.focus({ preventScroll: true });
}

function submitMarkdownModal() {
  const context = app.markdownModalContext;
  if (!context) return;
  const source = app.markdownSourceInput.value.replace(/\r\n?/g, '\n');
  if (!source.trim()) {
    setMarkdownError('请输入 Markdown 内容。');
    return;
  }

  if (context.mode === 'edit') {
    const element = getElement(context.elementId);
    if (!element || element.type !== 'markdown') {
      closeMarkdownModal();
      return;
    }
    element.source = source;
    syncMarkdownElement(element);
    closeMarkdownModal();
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
    return;
  }

  const center = context.world || viewportCenterWorld();
  const element = createMarkdownElement(source, 0, 0, MARKDOWN_DEFAULT_WIDTH);
  element.x = center.x - element.w / 2;
  element.y = center.y - element.h / 2;
  state.elements.push(element);
  state.selectedIds = [element.id];
  state.activeMind = null;
  state.tool = 'select';
  if (app.svg) app.svg.dataset.tool = 'select';
  closeMarkdownModal();
  renderAll();
  syncBoardChrome();
  pushHistory();
  revealWorldRect(boundsOf(element), { left: 92, right: 56, top: 36, bottom: 72 });
  renderInspector();
}

/* ---------- Markdown toolbar ---------- */

function applyMarkdownEdit(start, end, replacement, nextStart, nextEnd) {
  const input = app.markdownSourceInput;
  if (!input) return;
  input.focus({ preventScroll: true });
  input.setSelectionRange(start, end);
  let inserted = false;
  if (typeof document.execCommand === 'function') {
    try {
      inserted = document.execCommand('insertText', false, replacement);
    } catch (error) {
      inserted = false;
    }
  }
  if (!inserted) {
    input.value = input.value.slice(0, start) + replacement + input.value.slice(end);
  }
  const max = input.value.length;
  input.setSelectionRange(clamp(nextStart, 0, max), clamp(nextEnd, 0, max));
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function markdownWrapSelection(prefix, suffix, placeholder) {
  const input = app.markdownSourceInput;
  if (!input) return;
  const value = input.value;
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? start;
  const selected = value.slice(start, end);

  if (!selected) {
    const replacement = `${prefix}${placeholder}${suffix}`;
    const innerStart = start + prefix.length;
    applyMarkdownEdit(start, end, replacement, innerStart, innerStart + placeholder.length);
    return;
  }

  const leadingMatch = selected.match(/^\s*/u);
  const leading = leadingMatch ? leadingMatch[0] : '';
  const rest = selected.slice(leading.length);
  const trailingMatch = rest.match(/\s*$/u);
  const trailing = trailingMatch ? trailingMatch[0] : '';
  const core = rest.slice(0, rest.length - trailing.length);
  if (!core) {
    const replacement = `${prefix}${placeholder}${suffix}`;
    const innerStart = start + prefix.length;
    applyMarkdownEdit(start, end, replacement, innerStart, innerStart + placeholder.length);
    return;
  }

  const replacement = `${leading}${prefix}${core}${suffix}${trailing}`;
  const innerStart = start + leading.length + prefix.length;
  applyMarkdownEdit(start, end, replacement, innerStart, innerStart + core.length);
}

function markdownLineRegion(input) {
  const value = input.value;
  const start = input.selectionStart ?? 0;
  let end = input.selectionEnd ?? start;
  if (end > start && value[end - 1] === '\n') end -= 1;
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  let lineEnd = value.indexOf('\n', end);
  if (lineEnd === -1) lineEnd = value.length;
  return {
    start: lineStart,
    end: lineEnd,
    text: value.slice(lineStart, lineEnd)
  };
}

function applyMarkdownLineFormat({ placeholder, prefix, transform }) {
  const input = app.markdownSourceInput;
  if (!input) return;
  const region = markdownLineRegion(input);

  if (!region.text.trim()) {
    const replacement = `${prefix}${placeholder}`;
    const innerStart = region.start + prefix.length;
    applyMarkdownEdit(region.start, region.end, replacement, innerStart, innerStart + placeholder.length);
    return;
  }

  const replacement = region.text
    .split('\n')
    .map((line, index) => transform(line, index))
    .join('\n');
  const caret = region.start + replacement.length;
  applyMarkdownEdit(region.start, region.end, replacement, caret, caret);
}

function applyMarkdownHeading(level) {
  const prefix = `${'#'.repeat(level)} `;
  applyMarkdownLineFormat({
    placeholder: '章节标题',
    prefix,
    transform(line) {
      if (!line.trim()) return line;
      return `${prefix}${line.replace(/^\s{0,3}#{1,6}\s+/u, '')}`;
    }
  });
}

function applyMarkdownList(kind) {
  const templates = {
    ul: { prefix: '- ', placeholder: '列表项' },
    ol: { prefix: '1. ', placeholder: '列表项' },
    task: { prefix: '- [ ] ', placeholder: '待办事项' }
  };
  const template = templates[kind] || templates.ul;
  let counter = 1;
  applyMarkdownLineFormat({
    placeholder: template.placeholder,
    prefix: template.prefix,
    transform(line) {
      if (!line.trim()) return line;
      if (kind === 'task' && /^\s*[-*+]\s+\[[ xX]\]\s+/u.test(line)) return line;
      const indentMatch = line.match(/^\s*/u);
      const indent = indentMatch ? indentMatch[0] : '';
      const content = line
        .slice(indent.length)
        .replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s*)?/u, '');
      const marker = kind === 'ol' ? `${counter++}. ` : kind === 'task' ? '- [ ] ' : '- ';
      return `${indent}${marker}${content}`;
    }
  });
}

function applyMarkdownQuote() {
  applyMarkdownLineFormat({
    placeholder: '引用文字',
    prefix: '> ',
    transform(line) {
      if (!line.trim()) return line;
      if (/^\s{0,3}>/u.test(line)) return line;
      return `> ${line}`;
    }
  });
}

function markdownInsertLink() {
  const input = app.markdownSourceInput;
  if (!input) return;
  const value = input.value;
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? start;
  const selected = value.slice(start, end);
  const label = '链接文本';
  const url = 'https://example.com';

  if (!selected.trim()) {
    const replacement = `[${label}](${url})`;
    const innerStart = start + 1;
    applyMarkdownEdit(start, end, replacement, innerStart, innerStart + label.length);
    return;
  }

  const leadingMatch = selected.match(/^\s*/u);
  const leading = leadingMatch ? leadingMatch[0] : '';
  const rest = selected.slice(leading.length);
  const trailingMatch = rest.match(/\s*$/u);
  const trailing = trailingMatch ? trailingMatch[0] : '';
  const core = rest.slice(0, rest.length - trailing.length);
  if (!core) {
    const replacement = `[${label}](${url})`;
    const innerStart = start + 1;
    applyMarkdownEdit(start, end, replacement, innerStart, innerStart + label.length);
    return;
  }

  const replacement = `${leading}[${core}](${url})${trailing}`;
  const urlStart = start + leading.length + 1 + core.length + 2;
  applyMarkdownEdit(start, end, replacement, urlStart, urlStart + url.length);
}

function markdownInsertBlock(block, innerStart, innerEnd) {
  const input = app.markdownSourceInput;
  if (!input) return;
  const value = input.value;
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? start;
  const prefix = value.slice(0, start);
  const suffix = value.slice(end);
  let before = '';
  if (prefix && !prefix.endsWith('\n\n')) before = prefix.endsWith('\n') ? '\n' : '\n\n';
  let after = '';
  if (suffix && !suffix.startsWith('\n\n')) after = suffix.startsWith('\n') ? '\n' : '\n\n';
  const replacement = before + block + after;
  const base = start + before.length;
  applyMarkdownEdit(start, end, replacement, base + innerStart, base + innerEnd);
}

function markdownInsertCodeBlock() {
  const input = app.markdownSourceInput;
  if (!input) return;
  const value = input.value;
  const start = input.selectionStart ?? 0;
  const end = input.selectionEnd ?? start;
  const selected = value.slice(start, end);
  const fence = '```';
  const hasSelection = Boolean(selected.trim());
  const content = hasSelection ? selected : '代码';
  const block = `${fence}\n${content}\n${fence}`;
  const innerStart = fence.length + 1;
  markdownInsertBlock(block, innerStart, innerStart + content.length);
}

function markdownInsertTable() {
  const firstHeader = '列 1';
  const block = `| ${firstHeader} | 列 2 | 列 3 |\n| --- | --- | --- |\n|  |  |  |`;
  const innerStart = block.indexOf(firstHeader);
  markdownInsertBlock(block, innerStart, innerStart + firstHeader.length);
}

function applyMarkdownToolbarAction(action) {
  if (!app.markdownModal || app.markdownModal.hidden || !app.markdownSourceInput) return;
  switch (action) {
    case 'bold':
      markdownWrapSelection('**', '**', '加粗文本');
      break;
    case 'italic':
      markdownWrapSelection('*', '*', '斜体文本');
      break;
    case 'underline':
      markdownWrapSelection('<u>', '</u>', '下划线文本');
      break;
    case 'strike':
      markdownWrapSelection('~~', '~~', '删除线文本');
      break;
    case 'inline-code':
      markdownWrapSelection('`', '`', '行内代码');
      break;
    case 'h1':
      applyMarkdownHeading(1);
      break;
    case 'h2':
      applyMarkdownHeading(2);
      break;
    case 'h3':
      applyMarkdownHeading(3);
      break;
    case 'ul':
      applyMarkdownList('ul');
      break;
    case 'ol':
      applyMarkdownList('ol');
      break;
    case 'task':
      applyMarkdownList('task');
      break;
    case 'quote':
      applyMarkdownQuote();
      break;
    case 'link':
      markdownInsertLink();
      break;
    case 'code-block':
      markdownInsertCodeBlock();
      break;
    case 'table':
      markdownInsertTable();
      break;
    case 'hr':
      markdownInsertBlock('---', 3, 3);
      break;
    default:
      break;
  }
}

function onMarkdownToolbarClick(event) {
  const button = event.target.closest?.('[data-md-action]');
  if (!button || !app.markdownToolbar.contains(button)) return;
  event.preventDefault();
  applyMarkdownToolbarAction(button.dataset.mdAction);
}

function getSelectedMarkdown() {
  const selected = getSelectedElements();
  return selected.length === 1 && selected[0].type === 'markdown' ? selected[0] : null;
}

function editSelectedMarkdown() {
  const element = getSelectedMarkdown();
  if (element) openMarkdownModal({ mode: 'edit', elementId: element.id });
}

async function copySelectedMarkdown() {
  const element = getSelectedMarkdown();
  if (!element) return;
  const copied = await copyTextToClipboard(element.source);
  showToast(copied ? '已复制 Markdown 源码' : '复制失败，请手动选择源码复制');
}

/* ---------- Comments ---------- */

function setCommentError(message) {
  app.commentError.textContent = message;
  app.commentError.hidden = !message;
  if (message) app.commentTextInput.focus({ preventScroll: true });
}

function cancelCommentOpenAnimation() {
  if (app.commentExpandAnimation) {
    app.commentExpandAnimation.cancel();
    app.commentExpandAnimation = null;
  }
  if (!app.world) return;
  app.world.querySelectorAll('.comment-card.is-expanding').forEach((card) => {
    card.classList.remove('is-expanding');
    card.removeAttribute('transform');
    card.style.transform = '';
    card.style.opacity = '';
  });
}

function animateCommentGroupOpen(groupKey) {
  const group = getCommentGroupByKey(groupKey);
  if (!group || !app.world) return;
  const card = [...app.world.querySelectorAll('.comment-card')]
    .find((element) => element.dataset.commentGroupKey === groupKey);
  if (!card) return;
  const badge = getCommentWindowBounds(group.comments[0]);
  const bounds = getCommentGroupCardBounds(group);
  if (!bounds) return;
  const startScaleX = badge.w / bounds.w;
  const startScaleY = badge.h / bounds.h;
  const startTranslateX = badge.x - startScaleX * bounds.x;
  const startTranslateY = badge.y - startScaleY * bounds.y;
  const startTransform = `translate(${fmt(startTranslateX)}px, ${fmt(startTranslateY)}px) scale(${fmt(startScaleX)}, ${fmt(startScaleY)})`;
  const lineTransform = `translate(0px, ${fmt(startTranslateY)}px) scale(1, ${fmt(startScaleY)})`;
  const endTransform = 'translate(0px, 0px) scale(1, 1)';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  card.classList.add('is-expanding');

  if (reducedMotion || typeof card.animate !== 'function') {
    card.classList.remove('is-expanding');
    return;
  }

  const animation = card.animate([
    { transform: startTransform, opacity: 0.6, offset: 0, easing: 'cubic-bezier(0.25, 0.7, 0.25, 1)' },
    { transform: lineTransform, opacity: 1, offset: 0.46, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    { transform: endTransform, opacity: 1, offset: 1 }
  ], {
    duration: 360,
    fill: 'both'
  });
  app.commentExpandAnimation = animation;
  animation.addEventListener('finish', () => {
    if (app.commentExpandAnimation === animation) app.commentExpandAnimation = null;
    card.classList.remove('is-expanding');
    card.style.transform = '';
    card.style.opacity = '';
    animation.cancel();
  });
}

function commentPopoverAnchor(comment, target, world, targetNodeId = null) {
  if (comment) {
    const group = getCommentGroupForComment(comment);
    const bounds = group && app.expandedCommentGroupKey === group.key
      ? getCommentCardBounds(comment)
      : getCommentWindowBounds(comment);
    return { bounds };
  }
  if (target) return { bounds: commentTargetAnchor(target, targetNodeId) || boundsOf(target) };
  if (world) return { point: world };
  return null;
}

function commentPopoverClientRect(anchor) {
  if (!anchor || !app.svg) return null;
  const svgRect = app.svg.getBoundingClientRect();
  if (anchor.point) {
    const local = worldToLocal(anchor.point.x, anchor.point.y);
    const left = svgRect.left + local.x;
    const top = svgRect.top + local.y;
    return { left, top, right: left, bottom: top, width: 0, height: 0 };
  }
  const local = worldRectToLocal(anchor.bounds);
  const left = svgRect.left + local.x;
  const top = svgRect.top + local.y;
  return {
    left,
    top,
    right: left + local.w,
    bottom: top + local.h,
    width: local.w,
    height: local.h
  };
}

function positionCommentPopover(comment, target, world, targetNodeId = null) {
  if (!app.commentModal || app.commentModal.hidden) return;
  const anchorRect = commentPopoverClientRect(commentPopoverAnchor(comment, target, world, targetNodeId));
  if (!anchorRect) return;
  const popover = app.commentModal;
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const margin = 12;
  const gap = 14;
  let left = anchorRect.right + gap;
  if (left + width > window.innerWidth - margin) left = anchorRect.left - width - gap;
  left = clamp(left, margin, Math.max(margin, window.innerWidth - width - margin));
  let top = anchorRect.top;
  if (top + height > window.innerHeight - margin) top = window.innerHeight - height - margin;
  top = clamp(top, margin, Math.max(margin, window.innerHeight - height - margin));
  popover.style.left = `${Math.round(left)}px`;
  popover.style.top = `${Math.round(top)}px`;
  const anchorCenterX = anchorRect.left + anchorRect.width / 2;
  const anchorCenterY = anchorRect.top + anchorRect.height / 2;
  popover.dataset.side = left + width / 2 >= anchorCenterX ? 'right' : 'left';
  popover.style.setProperty('--popover-arrow-top', `${Math.round(clamp(anchorCenterY - top, 22, Math.max(22, height - 22)))}px`);
}

function openCommentModal(context) {
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeShapeFlyout();
  const isEdit = context.mode === 'edit';
  const comment = isEdit ? state.comments.find((item) => item.id === context.commentId) : null;
  if (isEdit && !comment) return;
  const targetId = context.targetId || (comment && comment.targetId) || null;
  const target = targetId ? getElement(targetId) : null;
  const world = context.world || null;
  const targetNodeId = target && target.type === 'mindmap'
    ? resolveMindCommentNodeId(target, context.targetNodeId || (comment && comment.targetNodeId) || null, world)
    : null;
  if (isEdit && comment) {
    revealWorldRect(getCommentWindowBounds(comment), { left: 24, right: 24, top: 24, bottom: 24 });
  }

  app.commentModalContext = {
    mode: context.mode,
    commentId: context.commentId || null,
    world,
    targetId,
    targetNodeId
  };
  const ordinal = comment ? state.comments.indexOf(comment) + 1 : 0;
  app.commentModalTitle.textContent = isEdit ? `编辑批注 #${ordinal}` : '添加批注';
  app.commentModalCopy.textContent = isEdit
    ? '修改后保存；批注会继续汇总在目标右上角外沿的圆圈中。'
    : target
      ? '保存后会汇总到目标右上角外沿的圆圈中，点击圆圈会在原位置展开为批注框。'
      : '保存后会显示为点击位置的圆圈，点击圆圈会在原位置展开为批注框。';
  app.commentTextInput.value = comment ? comment.text : '';
  app.commentConfirm.textContent = isEdit ? '保存' : '添加批注';
  app.commentDelete.hidden = !isEdit;
  const targetLabel = isEdit
    ? comment.targetId
      ? commentTargetLabel(comment.targetId, comment.targetNodeId || targetNodeId)
      : ''
    : target
      ? commentTargetLabel(target.id, targetNodeId)
      : '';
  app.commentModalTarget.textContent = targetLabel ? `贴附对象：${targetLabel}` : '位置：画布空白处';
  app.commentModalTarget.hidden = false;
  setCommentError('');
  app.commentModal.hidden = false;
  positionCommentPopover(isEdit ? comment : null, target, world, targetNodeId);
  requestAnimationFrame(() => {
    if (!app.commentModal || app.commentModal.hidden) return;
    positionCommentPopover(isEdit ? comment : null, target, world, targetNodeId);
    app.commentTextInput.focus({ preventScroll: true });
    const end = app.commentTextInput.value.length;
    app.commentTextInput.setSelectionRange(end, end);
  });
}

function closeCommentModal() {
  if (!app.commentModal || app.commentModal.hidden) return;
  app.commentModal.hidden = true;
  app.commentModalContext = null;
  setCommentError('');
  app.svg.focus({ preventScroll: true });
}

function submitCommentModal() {
  const context = app.commentModalContext;
  if (!context) return;
  const text = app.commentTextInput.value.trim();
  if (!text) {
    setCommentError('请输入批注内容。');
    return;
  }

  if (context.mode === 'edit') {
    const comment = state.comments.find((item) => item.id === context.commentId);
    if (!comment) {
      closeCommentModal();
      return;
    }
    comment.text = text;
    closeCommentModal();
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
    return;
  }

  const target = context.targetId ? getElement(context.targetId) : null;
  const targetNodeId = target && target.type === 'mindmap'
    ? resolveMindCommentNodeId(target, context.targetNodeId, context.world)
    : null;
  const targetAnchor = target ? commentTargetAnchor(target, targetNodeId) || boundsOf(target) : null;
  const world = context.world || { x: 0, y: 0 };
  const comment = {
    id: uid('cmt'),
    text,
    x: world.x,
    y: world.y,
    targetId: target ? target.id : null,
    targetNodeId,
    offsetX: 0,
    offsetY: 0
  };
  state.comments.push(comment);
  const commentBounds = getCommentWindowBounds(comment);
  comment.x = commentBounds.x + commentBounds.w / 2;
  comment.y = commentBounds.y + commentBounds.h / 2;
  if (targetAnchor) {
    comment.offsetX = commentBounds.x - targetAnchor.x;
    comment.offsetY = commentBounds.y - targetAnchor.y;
  }
  cancelCommentOpenAnimation();
  app.expandedCommentGroupKey = null;
  state.tool = 'select';
  state.selectedIds = [];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  closeCommentModal();
  renderAll();
  if (target) revealWorldRect(getCommentWindowBounds(comment), { left: 24, right: 24, top: 24, bottom: 24 });
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function removeComments(commentIds, { closeModal = false } = {}) {
  const ids = new Set((Array.isArray(commentIds) ? commentIds : [commentIds]).filter(Boolean));
  const existing = new Set(state.comments.filter((comment) => ids.has(comment.id)).map((comment) => comment.id));
  if (!existing.size) return false;
  const attachedLineIds = state.elements
    .filter((element) => element.type === 'line' && (existing.has(element.startId) || existing.has(element.endId)))
    .map((element) => element.id);
  state.comments = state.comments.filter((comment) => !existing.has(comment.id));
  if (attachedLineIds.length) {
    removeElementsDeep(attachedLineIds);
    state.selectedIds = state.selectedIds.filter((id) => getElement(id));
    if (state.activeMind && attachedLineIds.includes(state.activeMind.mapId)) state.activeMind = null;
  }
  if (closeModal || (app.commentModalContext && existing.has(app.commentModalContext.commentId))) {
    closeCommentModal();
  }
  if (app.commentMenuContext && app.commentMenuContext.commentIds.some((id) => existing.has(id))) {
    closeCommentMenu();
  }
  if (app.expandedCommentGroupKey && !getCommentGroupByKey(app.expandedCommentGroupKey)) {
    cancelCommentOpenAnimation();
    app.expandedCommentGroupKey = null;
  }
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  return true;
}

function removeComment(commentId, options = {}) {
  return removeComments([commentId], options);
}

function deleteCurrentComment() {
  const context = app.commentModalContext;
  if (!context || context.mode !== 'edit') return;
  removeComment(context.commentId, { closeModal: true });
}

/* ---------- To-do cards ---------- */

function setTodoError(message) {
  app.todoError.textContent = message;
  app.todoError.hidden = !message;
  if (message) app.todoItemsInput.focus({ preventScroll: true });
}

function getSelectedTodo() {
  const selected = getSelectedElements();
  return selected.length === 1 && selected[0].type === 'todo' ? selected[0] : null;
}

function editSelectedTodo() {
  const element = getSelectedTodo();
  if (element) openTodoModal({ mode: 'edit', elementId: element.id });
}

function openTodoModal(context) {
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeShapeFlyout();
  const isEdit = context.mode === 'edit';
  const element = isEdit ? getElement(context.elementId) : null;
  if (isEdit && (!element || element.type !== 'todo')) return;

  app.todoModalContext = {
    mode: context.mode,
    elementId: context.elementId || null,
    world: context.world || null
  };
  app.todoModalTitle.textContent = isEdit ? '编辑待办' : '添加待办';
  app.todoModalCopy.textContent = isEdit
    ? '修改标题和待办内容；完成状态会保留在 [x] 标记中。'
    : '待办清单会以卡片形式放在画布上。';
  app.todoTitleInput.value = element ? element.title : '待办清单';
  app.todoItemsInput.value = element
    ? element.items.map((item) => `${item.done ? '[x]' : '[ ]'} ${item.text}`).join('\n')
    : '';
  app.todoConfirm.textContent = isEdit ? '保存' : '添加待办';
  setTodoError('');
  app.todoModal.hidden = false;
  requestAnimationFrame(() => {
    if (!app.todoModal || app.todoModal.hidden) return;
    app.todoItemsInput.focus({ preventScroll: true });
    const end = app.todoItemsInput.value.length;
    app.todoItemsInput.setSelectionRange(end, end);
  });
}

function closeTodoModal() {
  if (!app.todoModal || app.todoModal.hidden) return;
  app.todoModal.hidden = true;
  app.todoModalContext = null;
  setTodoError('');
  app.svg.focus({ preventScroll: true });
}

function submitTodoModal() {
  const context = app.todoModalContext;
  if (!context) return;
  const title = app.todoTitleInput.value.trim().slice(0, 80) || '待办清单';
  const items = normalizeTodoItems(parseTodoLines(app.todoItemsInput.value));
  if (!items.length) {
    setTodoError('至少添加一条待办事项。');
    return;
  }

  if (context.mode === 'edit') {
    const element = getElement(context.elementId);
    if (!element || element.type !== 'todo') {
      closeTodoModal();
      return;
    }
    element.title = title;
    element.items = items;
    syncTodoElement(element);
    closeTodoModal();
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
    return;
  }

  const world = context.world || { x: 0, y: 0 };
  const element = createTodoElement(title, items, world);
  state.elements.push(element);
  state.tool = 'select';
  state.selectedIds = [element.id];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  closeTodoModal();
  renderAll();
  syncBoardChrome();
  pushHistory();
  revealWorldRect(boundsOf(element), { left: 92, right: 56, top: 36, bottom: 72 });
  renderInspector();
}

/* ---------- Normalisation helpers for ink ---------- */

function normalizeInkElement(element) {
  const points = element.points;
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  const pad = Math.max(2, element.style.strokeWidth * 0.5 + 1);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  element.x = minX - pad;
  element.y = minY - pad;
  element.w = Math.max(1, maxX - minX + pad * 2);
  element.h = Math.max(1, maxY - minY + pad * 2);
  element.points = points.map(([x, y]) => [round2(x - element.x), round2(y - element.y)]);
  return element;
}

function makeInkElement(points, stroke, strokeWidth) {
  const element = {
    id: uid('el'),
    type: 'ink',
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    points: points.map((point) => [point[0], point[1]]),
    style: { stroke, strokeWidth, opacity: 1 }
  };
  return normalizeInkElement(element);
}

/* ---------- Sample board ---------- */

function starPoints(cx, cy, outer, inner) {
  const points = [];
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  points.push([points[0][0], points[0][1]]);
  return points;
}

function buildSampleState() {
  const previousSettings = state.toolSettings;
  state.toolSettings = deepClone(DEFAULT_TOOL_SETTINGS);
  try {
    const shapes = {};
    const specs = [
      { key: 'start', shape: 'terminal', x: 86, y: 132, w: 154, h: 54, text: '开始', stroke: '#0f766e' },
      { key: 'research', shape: 'process', x: 80, y: 234, w: 166, h: 62, text: '需求梳理', stroke: '#475569' },
      { key: 'decision', shape: 'decision', x: 63, y: 348, w: 200, h: 104, text: '方案通过？', stroke: '#b45309' },
      { key: 'revise', shape: 'process', x: 80, y: 518, w: 166, h: 62, text: '调整方案', stroke: '#475569' },
      { key: 'prototype', shape: 'process', x: 356, y: 368, w: 172, h: 64, text: '原型设计', stroke: '#475569' },
      { key: 'develop', shape: 'process', x: 356, y: 488, w: 172, h: 64, text: '开发测试', stroke: '#475569' },
      { key: 'release', shape: 'terminal', x: 367, y: 606, w: 150, h: 54, text: '正式发布', stroke: '#0f766e' },
      { key: 'note', shape: 'note', x: 66, y: 620, w: 190, h: 92, text: '上线前预留\n2 周缓冲期', stroke: '#b45309' }
    ];
    for (const spec of specs) {
      const element = createShapeElement(spec.shape, spec.x, spec.y, spec.w, spec.h);
      element.text = spec.text;
      element.style.stroke = spec.stroke;
      element.style.fill = SHAPE_DEFS[spec.shape].fill;
      shapes[spec.key] = element;
    }

    const lineStyle = { stroke: '#475569', strokeWidth: 2 };
    const makeLine = (from, to) => {
      const line = createLineElement({ x: 0, y: 0 }, { x: 0, y: 0 }, { startId: shapes[from].id, endId: shapes[to].id });
      line.style.stroke = lineStyle.stroke;
      line.style.strokeWidth = lineStyle.strokeWidth;
      line.style.routing = 'straight';
      line.style.startArrow = false;
      line.style.endArrow = true;
      return line;
    };
    const lines = [
      makeLine('start', 'research'),
      makeLine('research', 'decision'),
      makeLine('decision', 'prototype'),
      makeLine('decision', 'revise'),
      makeLine('prototype', 'develop'),
      makeLine('develop', 'release')
    ];

    const title = createTextElement(44, 20, 300);
    title.text = '产品发布规划';
    title.style.fontSize = 34;
    title.style.fontWeight = 700;
    title.style.textColor = '#1f2937';
    syncTextElement(title);

    const subtitle = createTextElement(44, 84, 470);
    subtitle.text = '从构思到上线 · 用一块画布梳理全流程';
    subtitle.style.fontSize = 16;
    subtitle.style.fontWeight = 400;
    subtitle.style.textColor = '#64748b';
    syncTextElement(subtitle);

    const underline = makeInkElement(
      [[44, 79], [88, 76], [135, 77.5], [184, 74.5], [232, 76], [276, 73.5], [318, 75]],
      '#4f46e5',
      3.4
    );
    const star = makeInkElement(starPoints(366, 48, 15, 6.2), '#f59e0b', 2.8);

    const yesLabel = createTextElement(291, 356, 32);
    yesLabel.text = '是';
    yesLabel.style.fontSize = 15;
    yesLabel.style.fontWeight = 600;
    yesLabel.style.textAlign = 'center';
    yesLabel.style.textColor = '#15803d';
    syncTextElement(yesLabel);

    const noLabel = createTextElement(122, 465, 34);
    noLabel.text = '否';
    noLabel.style.fontSize = 15;
    noLabel.style.fontWeight = 600;
    noLabel.style.textAlign = 'center';
    noLabel.style.textColor = '#b91c1c';
    syncTextElement(noLabel);

    const map = createMindmapElement(965, 300);
    map.theme = 0;
    map.fontSize = 17;
    map.tree.text = '产品发布';
    map.tree.children = [
      {
        ...createMindNode('用户增长'),
        side: 'right',
        children: [createMindNode('内容预热'), createMindNode('渠道投放')]
      },
      {
        ...createMindNode('产品体验'),
        side: 'left',
        children: [createMindNode('新手引导'), createMindNode('关键流程')]
      },
      {
        ...createMindNode('发布节奏'),
        side: 'right',
        children: [createMindNode('内测'), createMindNode('灰度验证'), createMindNode('正式发布')]
      }
    ];

    const table = createTableElement(654, 548, 566, 216);
    table.rows = 4;
    table.cols = 3;
    table.cells = [
      ['阶段', '关键任务', '负责人'],
      ['需求', '用户访谈 · 竞品分析', '林晓'],
      ['设计', '原型评审 · 视觉定稿', '周宁'],
      ['发布', '灰度验证 · 正式上线', '陈默']
    ];
    table.style.header = true;

    const elements = [
      ...lines,
      title,
      subtitle,
      underline,
      star,
      shapes.start,
      shapes.research,
      shapes.decision,
      shapes.revise,
      shapes.prototype,
      shapes.develop,
      shapes.release,
      yesLabel,
      noLabel,
      shapes.note,
      map,
      table
    ];

    return {
      ...createDefaultState(),
      title: '产品发布规划',
      background: 'dots',
      elements,
      toolSettings: deepClone(DEFAULT_TOOL_SETTINGS)
    };
  } finally {
    state.toolSettings = previousSettings;
  }
}

/* ---------- Loading boards ---------- */

function applyBoardState(nextState, { fit = false, toast = '' } = {}) {
  if (state.editing) finishEditing(true);
  cancelInteraction();
  if (app.tablePlacement) cancelTablePlacement({ render: false });
  closeFileMenu();
  closeShapeContextMenu();
  closeShapeFlyout();
  closeTableFlyout();
  closeCommentMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  closeBoardLibraryMenu();
  if (app.connectorShapesModal && !app.connectorShapesModal.hidden) closeConnectorShapesModal();
  if (app.commentModal && !app.commentModal.hidden) closeCommentModal();
  if (app.linkModal && !app.linkModal.hidden) closeLinkModal();
  if (app.markdownModal && !app.markdownModal.hidden) closeMarkdownModal();
  if (app.todoModal && !app.todoModal.hidden) closeTodoModal();
  closeInlineEditor();

  state = nextState;
  if (!state.toolSettings) state.toolSettings = deepClone(DEFAULT_TOOL_SETTINGS);
  if (!state.background) state.background = 'dots';
  if (!Array.isArray(state.comments)) state.comments = [];
  state.backgroundColor = validColor(state.backgroundColor, CANVAS_BG_DEFAULT, false);
  if (!state.view) state.view = { x: 96, y: 64, scale: 1 };
  state.tool = 'select';
  state.selectedIds = [];
  state.activeMind = null;
  state.editing = null;
  cancelCommentOpenAnimation();
  app.expandedCommentGroupKey = null;
  if (app.svg) app.svg.dataset.tool = 'select';

  resetHistory();
  syncBoardChrome();
  renderAll();
  if (fit) fitView({ save: false });
  renderInspector();
  saveNow();
  renderBoardTabs();
  if (toast) showToast(toast);
}

function loadBlankBoard() {
  return createNewBoardTab({ toast: '已新建空白画布' });
}

function loadSampleBoard({ skipConfirm = false, toast = '已加载示例画布' } = {}) {
  if (!skipConfirm && state.elements.length) {
    if (!window.confirm('加载示例画布会替换当前画布，确定继续吗？')) return;
  }
  applyBoardState(buildSampleState(), { fit: true, toast });
}

function applyImportedData(raw) {
  const normalized = normalizeBoardData(raw);
  if (!normalized) throw new Error('invalid board');
  applyBoardState(normalized, { fit: true, toast: '已导入画布' });
}

/* ---------- Board tabs & workspace ---------- */

function boardTitleForDisplay(boardId) {
  if (boardId === workspaceIndex.activeId && state) {
    return state.title && state.title.trim() ? state.title : '未命名白板';
  }
  const meta = workspaceIndex.boards[boardId];
  return meta && meta.title ? meta.title : '未命名白板';
}

function renderBoardTabs() {
  if (!app.boardTabs) return;
  const openIds = (workspaceIndex.openIds || []).filter((id) => workspaceIndex.boards[id]);
  const onlyOne = openIds.length <= 1;
  app.boardTabs.innerHTML = openIds
    .map((boardId) => {
      const title = boardTitleForDisplay(boardId);
      const active = boardId === workspaceIndex.activeId;
      return `<div class="board-tab${active ? ' is-active' : ''}" data-board-tab="${escapeAttr(boardId)}">
        <button class="board-tab-main" type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" data-board-switch="${escapeAttr(boardId)}" title="${escapeAttr(title)}">
          <span class="board-tab-title">${escapeHTML(title)}</span>
        </button>
        <button class="board-tab-close" type="button" data-board-close="${escapeAttr(boardId)}" aria-label="关闭画布：${escapeAttr(title)}" title="${onlyOne ? '至少保留一个打开的画布' : '关闭画布'}"${onlyOne ? ' disabled' : ''}>×</button>
      </div>`;
    })
    .join('');
  const activeTab = app.boardTabs.querySelector('.board-tab.is-active');
  if (activeTab) activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function updateActiveBoardTabTitle() {
  const meta = workspaceIndex.boards[workspaceIndex.activeId];
  const title = state.title && state.title.trim() ? state.title : '未命名白板';
  if (meta) meta.title = title;
  const label = app.boardTabs.querySelector('.board-tab.is-active .board-tab-title');
  if (label) label.textContent = title;
  const activeTab = app.boardTabs.querySelector('.board-tab.is-active .board-tab-main');
  if (activeTab) activeTab.title = title;
}

function nextUntitledBoardTitle() {
  const titles = new Set(Object.values(workspaceIndex.boards).map((meta) => meta.title));
  if (workspaceIndex.activeId && state && state.title) titles.add(state.title);
  if (!titles.has('未命名白板')) return '未命名白板';
  let index = 2;
  while (titles.has(`未命名白板 ${index}`)) index += 1;
  return `未命名白板 ${index}`;
}

function renderBoardLibrary() {
  if (!app.boardLibraryMenu) return;
  const openIds = workspaceIndex.openIds || [];
  const openOrder = new Map(openIds.map((id, index) => [id, index]));
  const boards = Object.values(workspaceIndex.boards)
    .filter(Boolean)
    .map((meta) => ({ ...meta, title: boardTitleForDisplay(meta.id) }));
  boards.sort((a, b) => {
    const aActive = a.id === workspaceIndex.activeId;
    const bActive = b.id === workspaceIndex.activeId;
    if (aActive !== bActive) return aActive ? -1 : 1;
    const aOpen = openOrder.has(a.id);
    const bOpen = openOrder.has(b.id);
    if (aOpen !== bOpen) return aOpen ? -1 : 1;
    if (aOpen && bOpen) return openOrder.get(a.id) - openOrder.get(b.id);
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
  });
  const items = boards
    .map((meta) => {
      const active = meta.id === workspaceIndex.activeId;
      const open = openOrder.has(meta.id);
      const status = active ? '当前' : open ? '已打开' : '';
      return `<button type="button" class="menu-item board-library-item${active ? ' is-current' : ''}" role="menuitem" data-board-open="${escapeAttr(meta.id)}" title="${escapeAttr(meta.title)}">
        <span class="board-library-dot${open ? ' is-open' : ''}"></span>
        <span class="board-library-name">${escapeHTML(meta.title)}</span>
        <span class="board-library-status">${status}</span>
      </button>`;
    })
    .join('');
  app.boardLibraryMenu.innerHTML = `<button type="button" class="menu-item" role="menuitem" data-board-new="1">
      <span class="board-library-plus">+</span>
      <span>新建空白画布</span>
    </button>
    <div class="menu-sep" role="separator"></div>
    ${items}`;
}

function openBoardLibraryMenu() {
  if (!app.boardLibraryMenu) return;
  closeFileMenu();
  closeShapeContextMenu();
  closeCommentMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  closeShapeFlyout();
  renderBoardLibrary();
  app.boardLibraryMenu.hidden = false;
  app.boardLibraryBtn.setAttribute('aria-expanded', 'true');
}

function closeBoardLibraryMenu() {
  if (!app.boardLibraryMenu || app.boardLibraryMenu.hidden) return;
  app.boardLibraryMenu.hidden = true;
  app.boardLibraryBtn.setAttribute('aria-expanded', 'false');
}

function prepareBoardTransition() {
  if (state.editing) finishEditing(true);
  cancelInteraction();
  closeFileMenu();
  closeShapeContextMenu();
  closeShapeFlyout();
  closeCommentMenu();
  closeCanvasCreateMenus();
  closeConnectorShapeMenu();
  closeBoardLibraryMenu();
  if (app.connectorShapesModal && !app.connectorShapesModal.hidden) closeConnectorShapesModal();
  if (app.commentModal && !app.commentModal.hidden) closeCommentModal();
  if (app.linkModal && !app.linkModal.hidden) closeLinkModal();
  if (app.markdownModal && !app.markdownModal.hidden) closeMarkdownModal();
  if (app.todoModal && !app.todoModal.hidden) closeTodoModal();
  return saveNow();
}

function switchToBoard(boardId, { toast = '' } = {}) {
  if (!boardId || boardId === workspaceIndex.activeId) return false;
  if (!workspaceIndex.boards[boardId]) return false;
  const nextState = readBoardData(boardId);
  if (!nextState) {
    showToast('无法读取该画布');
    return false;
  }
  prepareBoardTransition();
  if (!workspaceIndex.openIds.includes(boardId)) workspaceIndex.openIds.push(boardId);
  workspaceIndex.activeId = boardId;
  applyBoardState(nextState, { fit: false, toast });
  return true;
}

function createNewBoardTab({ toast = '已新建空白画布' } = {}) {
  prepareBoardTransition();
  const boardId = uid('board');
  const nextState = createDefaultState();
  nextState.title = nextUntitledBoardTitle();
  workspaceIndex.boards[boardId] = {
    id: boardId,
    title: nextState.title,
    updatedAt: new Date().toISOString(),
    elementCount: 0,
    commentCount: 0
  };
  workspaceIndex.openIds.push(boardId);
  workspaceIndex.activeId = boardId;
  applyBoardState(nextState, { fit: false, toast });
  return true;
}

function closeBoardTab(boardId) {
  const openIds = workspaceIndex.openIds || [];
  if (!openIds.includes(boardId)) return false;
  if (openIds.length <= 1) {
    showToast('至少保留一个打开的画布');
    return false;
  }
  const index = openIds.indexOf(boardId);
  const remainingOpen = openIds.filter((id) => id !== boardId);
  if (boardId !== workspaceIndex.activeId) {
    workspaceIndex.openIds = remainingOpen;
    writeWorkspaceIndex();
    renderBoardTabs();
    if (app.boardLibraryMenu && !app.boardLibraryMenu.hidden) renderBoardLibrary();
    return true;
  }

  const nextBoardId = openIds[index + 1] || openIds[index - 1];
  prepareBoardTransition();
  const nextState = readBoardData(nextBoardId);
  if (!nextState) {
    writeWorkspaceIndex();
    renderBoardTabs();
    showToast('无法读取下一张画布');
    return false;
  }
  workspaceIndex.openIds = remainingOpen;
  workspaceIndex.activeId = nextBoardId;
  applyBoardState(nextState, { fit: false, toast: '已关闭画布' });
  return true;
}

function openBoardFromLibrary(boardId) {
  closeBoardLibraryMenu();
  if (!boardId || boardId === workspaceIndex.activeId) return;
  switchToBoard(boardId, { toast: '已切换画布' });
}

function normalizeUserName(value) {
  return String(value || '').replace(/\s+/gu, ' ').trim().slice(0, 24);
}

function userInitial(name) {
  const characters = Array.from(String(name || '').trim());
  return characters.length ? characters[0].toLocaleUpperCase() : '?';
}

function renderUserChip() {
  const user = activeUserProfile();
  if (app.userAvatar) app.userAvatar.textContent = userInitial(user?.name);
  if (app.userChipName) app.userChipName.textContent = user ? user.name : '选择用户';
  if (app.userBtn) app.userBtn.title = user ? `当前用户：${user.name} · 点击切换` : '选择或创建本地用户';
}

function renderUserModal() {
  if (!app.userModal) return;
  const hasUsers = userIndex.users.length > 0;
  if (app.userClose) app.userClose.hidden = !hasUsers;
  if (app.userModalTitle) app.userModalTitle.textContent = hasUsers ? '本地用户' : '先创建一个用户';
  if (app.userModalCopy) {
    app.userModalCopy.textContent = hasUsers
      ? '用户和画布只保存在当前浏览器中，不会上传服务器。切换用户后会读取各自的画布文件。'
      : '不同用户会各自保存画布文件。用户信息只保存在当前浏览器中，不会上传服务器。';
  }
  if (app.userCountLabel) app.userCountLabel.textContent = `${userIndex.users.length} 个用户`;
  if (app.userLegacyNote) {
    app.userLegacyNote.hidden = !(!hasUsers && !userIndex.legacyMigrated && hasLegacyUserData());
  }
  if (app.userList) {
    app.userList.innerHTML = hasUsers
      ? userIndex.users.map((user) => {
          const active = user.id === userIndex.activeUserId;
          const index = readWorkspaceIndexForUser(user.id);
          const count = index ? Object.keys(index.boards).length : 0;
          return `<button class="user-option${active ? ' active' : ''}" type="button" data-user-id="${escapeAttr(user.id)}">
            <span class="user-avatar" aria-hidden="true">${escapeHTML(userInitial(user.name))}</span>
            <span class="user-option-main"><strong>${escapeHTML(user.name)}</strong><small>${count} 个画布 · 本地保存</small></span>
            ${active ? '<span class="user-option-tag">当前</span>' : ''}
          </button>`;
        }).join('')
      : '<div class="user-empty">还没有本地用户。输入名字后，这个浏览器会为该用户建立独立的画布文件。</div>';
  }
  if (app.userError) app.userError.hidden = true;
  renderUserChip();
}

function openUserModal() {
  if (!app.userModal) return;
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeShapeContextMenu();
  closeBoardLibraryMenu();
  closeCanvasCreateMenus();
  closeShapeFlyout();
  closeTableFlyout();
  closeConnectorShapeMenu();
  renderUserModal();
  app.userModal.hidden = false;
  requestAnimationFrame(() => {
    if (app.userNameInput) app.userNameInput.focus({ preventScroll: true });
  });
}

function closeUserModal() {
  if (!app.userModal || app.userModal.hidden) return;
  if (!userIndex.users.length) return;
  if (app.userError) app.userError.hidden = true;
  app.userModal.hidden = true;
}

function switchUser(userId) {
  const user = userIndex.users.find((item) => item.id === userId);
  if (!user) return false;
  if (userIndex.activeUserId === user.id) {
    closeUserModal();
    return true;
  }
  if (state.editing) finishEditing(true);
  if (app.tablePlacement) cancelTablePlacement({ render: false });
  if (userIndex.activeUserId) saveNow();
  userIndex.activeUserId = user.id;
  writeUserIndex();
  closeUserModal();
  renderUserChip();
  initializeWorkspace();
  showToast(`已切换用户：${user.name}`);
  return true;
}

function submitUserCreate() {
  const name = normalizeUserName(app.userNameInput ? app.userNameInput.value : '');
  if (!name) {
    if (app.userError) {
      app.userError.textContent = '请输入用户名。';
      app.userError.hidden = false;
    }
    if (app.userNameInput) app.userNameInput.focus({ preventScroll: true });
    return;
  }
  const existing = userIndex.users.find(
    (user) => user.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  );
  if (existing) {
    if (app.userNameInput) app.userNameInput.value = '';
    switchUser(existing.id);
    return;
  }
  const isFirstUser = userIndex.users.length === 0;
  const user = {
    id: uid('user'),
    name,
    createdAt: new Date().toISOString()
  };
  userIndex.users.push(user);
  if (isFirstUser && !userIndex.legacyMigrated) {
    migrateLegacyDataToUser(user.id);
    userIndex.legacyMigrated = true;
  }
  if (app.userNameInput) app.userNameInput.value = '';
  if (app.userError) app.userError.hidden = true;
  switchUser(user.id);
}

function initializeUserSession() {
  userIndex = readUserIndex();
  renderUserChip();
  if (!activeUserProfile()) {
    if (app.saveStatus) setSaveStatus('saved', '等待选择用户');
    openUserModal();
    return false;
  }
  initializeWorkspace();
  return true;
}

function initializeWorkspace() {
  if (!activeUserProfile()) return;
  const stored = readWorkspaceIndex();
  if (stored) {
    workspaceIndex = stored;
    const candidateIds = [
      workspaceIndex.activeId,
      ...(workspaceIndex.openIds || []),
      ...Object.keys(workspaceIndex.boards || {})
    ];
    const seen = new Set();
    for (const boardId of candidateIds) {
      if (!boardId || seen.has(boardId)) continue;
      seen.add(boardId);
      const data = readBoardData(boardId);
      if (!data) continue;
      workspaceIndex.activeId = boardId;
      if (!workspaceIndex.openIds.includes(boardId)) workspaceIndex.openIds.push(boardId);
      applyBoardState(data, { fit: false });
      return;
    }
  }

  const boardId = uid('board');
  workspaceIndex = { version: 1, activeId: boardId, openIds: [boardId], boards: {} };
  applyBoardState(buildSampleState(), { fit: true });
}

/* ---------- Selection / hit testing ---------- */

function isTypingTarget(target) {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function hitAtClient(clientX, clientY, options = {}) {
  const stack = document.elementsFromPoint(clientX, clientY) || [];
  for (const node of stack) {
    if (!(node instanceof Element)) continue;
    const group = node.closest?.('[data-id]');
    if (!group || !app.world.contains(group)) continue;
    const element = getElement(group.getAttribute('data-id'));
    if (!element) continue;
    if (options.accept && !options.accept(element)) continue;
    const nodeGroup = node.closest?.('[data-node-id]');
    return {
      element,
      nodeId: nodeGroup ? nodeGroup.getAttribute('data-node-id') : null
    };
  }
  return null;
}

function findAttachCandidate(clientX, clientY, excludeIds = []) {
  const excluded = new Set(excludeIds.filter(Boolean));
  const stack = document.elementsFromPoint(clientX, clientY) || [];
  for (const node of stack) {
    if (!(node instanceof Element)) continue;
    const commentNode = node.closest?.('[data-comment-id]');
    if (
      commentNode &&
      ((app.commentLayer && app.commentLayer.contains(commentNode)) || (app.world && app.world.contains(commentNode)))
    ) {
      const comment = getCommentById(commentNode.getAttribute('data-comment-id'));
      if (comment && !excluded.has(comment.id)) {
        return { element: { id: comment.id, type: 'comment' }, comment };
      }
      continue;
    }
    const group = node.closest?.('[data-id]');
    if (!group || !app.world || !app.world.contains(group)) continue;
    const element = getElement(group.getAttribute('data-id'));
    if (!element || !ATTACHABLE_TYPES.has(element.type) || excluded.has(element.id)) continue;
    const nodeGroup = node.closest?.('[data-node-id]');
    return {
      element,
      nodeId: nodeGroup ? nodeGroup.getAttribute('data-node-id') : null
    };
  }
  return null;
}

function clearSelectionAndRefresh() {
  clearSelection();
  renderOverlay();
  renderInspector();
  updateHint();
}

/* ---------- Pointer capture ---------- */

function capturePointer(pointerId) {
  if (!interaction || pointerId == null) return;
  try {
    app.svg.setPointerCapture(pointerId);
    interaction.pointerCaptured = true;
  } catch (error) {
    /* pointer capture is best-effort */
  }
}

function releasePointer(pointerId) {
  if (pointerId == null) return;
  try {
    if (app.svg.hasPointerCapture && app.svg.hasPointerCapture(pointerId)) {
      app.svg.releasePointerCapture(pointerId);
    }
  } catch (error) {
    /* ignore */
  }
}

/* ---------- Pointer: interactions ---------- */

function startPan(event) {
  interaction = {
    kind: 'pan',
    pointerId: event.pointerId,
    startClient: { x: event.clientX, y: event.clientY },
    startView: { ...state.view },
    moved: false
  };
  document.body.classList.add('is-panning');
  capturePointer(event.pointerId);
  event.preventDefault();
}

function startSelectInteraction(event) {
  const world = screenToWorld(event.clientX, event.clientY);
  const hit = hitAtClient(event.clientX, event.clientY);
  const shift = event.shiftKey;

  if (!hit) {
    if (!shift) {
      clearSelectionAndRefresh();
    }
    interaction = {
      kind: 'marquee',
      pointerId: event.pointerId,
      startWorld: world,
      currentWorld: world,
      startClient: { x: event.clientX, y: event.clientY },
      baseSelection: [...state.selectedIds],
      additive: shift,
      moved: false
    };
    capturePointer(event.pointerId);
    renderOverlay();
    event.preventDefault();
    return;
  }

  const target = hit.element;

  if (shift) {
    if (state.selectedIds.includes(target.id)) {
      state.selectedIds = state.selectedIds.filter((id) => id !== target.id);
      if (state.activeMind && state.activeMind.mapId === target.id) state.activeMind = null;
      renderOverlay();
      renderInspector();
      updateHint();
      event.preventDefault();
      return;
    }
    state.selectedIds = [...state.selectedIds, target.id];
  }

  const wasSelected = state.selectedIds.includes(target.id);
  let pendingCollapse = null;
  if (!shift) {
    if (!wasSelected) {
      state.selectedIds = [target.id];
    } else if (state.selectedIds.length > 1) {
      // Keep the group selected so the user can drag it as a whole.
      // A plain click that does not turn into a drag will collapse the selection on pointerup.
      pendingCollapse = target.id;
    }
  }

  if (target.type === 'mindmap' && hit.nodeId) {
    state.activeMind = { mapId: target.id, nodeId: hit.nodeId };
  } else {
    state.activeMind = null;
  }

  renderOverlay();
  renderInspector();
  updateHint();

  const movable = target.locked ? [] : selectionMovementElements(getSelectedElements()).filter((element) => {
    if (element.type !== 'line') return true;
    return !element.startId && !element.endId;
  });

  const origins = new Map();
  for (const element of movable) {
    if (element.type === 'line') {
      origins.set(element.id, { x1: element.x1, y1: element.y1, x2: element.x2, y2: element.y2 });
    } else {
      origins.set(element.id, { x: element.x, y: element.y });
    }
  }
  interaction = {
    kind: 'drag',
    pointerId: event.pointerId,
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: world,
    origins,
    pendingCollapse,
    moved: false
  };

  event.preventDefault();
}

function startResize(event, handle) {
  const selected = getSelectedElements();
  if (selected.length !== 1) return;
  const element = selected[0];
  if (element.type === 'line' || element.type === 'mindmap') return;
  if (element.locked) return;

  interaction = {
    kind: 'resize',
    pointerId: event.pointerId,
    id: element.id,
    handle,
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: screenToWorld(event.clientX, event.clientY),
    orig: deepClone(element),
    moved: false
  };
  capturePointer(event.pointerId);
  event.preventDefault();
}

function startLineEndpointDrag(event, handle) {
  const selected = getSelectedElements();
  if (selected.length !== 1 || selected[0].type !== 'line') return;
  const line = selected[0];
  if (line.locked) return;
  interaction = {
    kind: 'line-end',
    pointerId: event.pointerId,
    id: line.id,
    which: handle === 'line-start' ? 'start' : 'end',
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: screenToWorld(event.clientX, event.clientY),
    orig: deepClone(line),
    candidateId: null,
    candidateNodeId: null,
    moved: false
  };
  capturePointer(event.pointerId);
  event.preventDefault();
}

function startElementConnection(event, elementId) {
  const source = getElement(elementId);
  if (!source || !ATTACHABLE_TYPES.has(source.type)) return;
  if (state.editing) finishEditing(true);
  const bounds = boundsOf(source);
  const start = { x: bounds.x + bounds.w, y: bounds.y + bounds.h / 2 };
  const world = screenToWorld(event.clientX, event.clientY);
  const line = createLineElement(start, world, { startId: source.id });
  state.elements.push(line);
  state.tool = 'select';
  state.selectedIds = [line.id];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  interaction = {
    kind: 'element-connect',
    pointerId: event.pointerId,
    id: line.id,
    sourceId: source.id,
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: world,
    candidateId: null,
    candidateNodeId: null,
    moved: false
  };
  capturePointer(event.pointerId);
  renderAll();
  event.preventDefault();
}

function startInkDraw(event) {
  const world = screenToWorld(event.clientX, event.clientY);
  const settings = state.toolSettings.pen;
  const element = {
    id: uid('el'),
    type: 'ink',
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    points: [[world.x, world.y]],
    style: { stroke: settings.stroke, strokeWidth: settings.strokeWidth, opacity: 1 }
  };
  state.elements.push(element);
  clearSelection();
  interaction = {
    kind: 'draw-ink',
    pointerId: event.pointerId,
    id: element.id,
    lastWorld: world
  };
  capturePointer(event.pointerId);
  renderAll();
  event.preventDefault();
}

function startShapeDraw(event) {
  const world = screenToWorld(event.clientX, event.clientY);
  const shape = state.toolSettings.shape.shape;
  const element = createShapeElement(shape, world.x, world.y, 1, 1);
  state.elements.push(element);
  clearSelection();
  interaction = {
    kind: 'draw-shape',
    pointerId: event.pointerId,
    id: element.id,
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: world,
    currentWorld: world,
    moved: false
  };
  capturePointer(event.pointerId);
  renderAll();
  event.preventDefault();
}

function startTableDraw(event) {
  const world = screenToWorld(event.clientX, event.clientY);
  const element = createTableElement(world.x, world.y, 1, 1);
  state.elements.push(element);
  clearSelection();
  interaction = {
    kind: 'draw-table',
    pointerId: event.pointerId,
    id: element.id,
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: world,
    currentWorld: world,
    moved: false
  };
  capturePointer(event.pointerId);
  renderAll();
  event.preventDefault();
}

function startLineDraw(event) {
  const world = screenToWorld(event.clientX, event.clientY);
  const hit = findAttachCandidate(event.clientX, event.clientY);
  const line = createLineElement(world, world, {
    startId: hit ? hit.element.id : null,
    startNodeId: hit ? hit.nodeId || null : null
  });
  state.elements.push(line);
  clearSelection();
  interaction = {
    kind: 'draw-line',
    pointerId: event.pointerId,
    id: line.id,
    startId: hit ? hit.element.id : null,
    startNodeId: hit ? hit.nodeId || null : null,
    startClient: { x: event.clientX, y: event.clientY },
    startWorld: world,
    candidateId: null,
    candidateNodeId: null,
    moved: false
  };
  capturePointer(event.pointerId);
  renderAll();
  event.preventDefault();
}

function startErase(event) {
  clearSelectionAndRefresh();
  interaction = {
    kind: 'erase',
    pointerId: event.pointerId,
    lastClient: { x: event.clientX, y: event.clientY },
    changed: false
  };
  capturePointer(event.pointerId);
  eraseAtClient(event.clientX, event.clientY);
  event.preventDefault();
}

function eraseAtClient(clientX, clientY) {
  const hit = hitAtClient(clientX, clientY);
  if (!hit) return;
  removeElementsDeep([hit.element.id]);
  state.selectedIds = state.selectedIds.filter((id) => getElement(id));
  if (state.activeMind && !getElement(state.activeMind.mapId)) state.activeMind = null;
  interaction.changed = true;
  renderCanvas();
  renderOverlay();
}

function handleToolPointerDown(event) {
  if (state.tool === 'select') {
    startSelectInteraction(event);
  } else if (state.tool === 'eraser') {
    startErase(event);
  } else if (state.tool === 'pen') {
    startInkDraw(event);
  } else if (state.tool === 'line') {
    startLineDraw(event);
  } else if (state.tool === 'shape') {
    startShapeDraw(event);
  } else if (state.tool === 'table') {
    startTableDraw(event);
  } else if (state.tool === 'text') {
    startTextCreate(event);
  } else if (state.tool === 'mindmap') {
    startMindCreate(event);
  }
}

function onPointerDown(event) {
  if (interaction) return;
  if (event.button !== 0 && event.button !== 1) return;

  app.svg.focus({ preventScroll: true });

  if (app.tablePlacement && event.button === 0 && !spaceDown) {
    event.preventDefault();
    placePendingTable(event.clientX, event.clientY);
    return;
  }

  if (event.button === 1 || spaceDown || state.tool === 'hand') {
    startPan(event);
    return;
  }

  if (state.editing) finishEditing(true);

  const target = event.target;
  if (target.closest?.('[data-todo-toggle]')) {
    return;
  }
  const commentUi = target.closest?.('[data-comment-badge], [data-comment-row], [data-comment-card]');
  if (
    commentUi &&
    state.tool !== 'line' &&
    ((app.world && app.world.contains(commentUi)) || (app.commentLayer && app.commentLayer.contains(commentUi)))
  ) {
    event.preventDefault();
    const badge = target.closest?.('[data-comment-badge]');
    if (badge) {
      const groupKey = badge.getAttribute('data-comment-group-key');
      cancelCommentOpenAnimation();
      app.expandedCommentGroupKey = groupKey;
      renderComments();
      animateCommentGroupOpen(groupKey);
      return;
    }
    const card = target.closest?.('[data-comment-card]');
    if (card && target.closest?.('[data-comment-collapse]')) {
      cancelCommentOpenAnimation();
      app.expandedCommentGroupKey = null;
      renderComments();
      return;
    }
    const row = target.closest?.('[data-comment-row]');
    if (row) {
      openCommentModal({ mode: 'edit', commentId: row.getAttribute('data-comment-id') });
      return;
    }
    return;
  }
  const actionElement = target.closest?.('[data-action]');
  if (actionElement && app.overlay.contains(actionElement)) {
    if (actionElement.dataset.action === 'mind-add-child') {
      event.preventDefault();
      mindAddChildFromAction(actionElement.dataset.mapId, actionElement.dataset.nodeId, { edit: true });
    } else if (actionElement.dataset.action === 'mind-delete-node') {
      event.preventDefault();
      mindDeleteNodeFromAction(actionElement.dataset.mapId, actionElement.dataset.nodeId);
    } else if (actionElement.dataset.action === 'flow-add-successor') {
      event.preventDefault();
      addFlowSuccessor(actionElement.dataset.id);
    }
    return;
  }

  const handleElement = target.closest?.('[data-handle]');
  if (handleElement && app.overlay.contains(handleElement)) {
    const handle = handleElement.dataset.handle;
    if (handle === 'connect') startElementConnection(event, handleElement.getAttribute('data-id'));
    else if (handle === 'line-start' || handle === 'line-end') startLineEndpointDrag(event, handle);
    else startResize(event, handle);
    return;
  }

  handleToolPointerDown(event);
}

function beginTextCreation(world) {
  const before = JSON.stringify(state.elements);
  const element = createTextElement(world.x, world.y);
  state.elements.push(element);
  state.tool = 'select';
  state.selectedIds = [element.id];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  syncBoardChrome();
  beginEditing({ elementId: element.id, kind: 'text', before });
}

function startTextCreate(event) {
  beginTextCreation(screenToWorld(event.clientX, event.clientY));
  event.preventDefault();
}

function beginMindmapCreation(world) {
  const before = JSON.stringify(state.elements);
  const map = createMindmapElement(world.x, world.y);
  state.elements.push(map);
  state.tool = 'select';
  state.selectedIds = [map.id];
  state.activeMind = { mapId: map.id, nodeId: map.tree.id };
  if (app.svg) app.svg.dataset.tool = 'select';
  syncBoardChrome();
  beginEditing({ elementId: map.id, kind: 'mind', nodeId: map.tree.id, before });
}

function startMindCreate(event) {
  const world = screenToWorld(event.clientX, event.clientY);
  const hit = hitAtClient(event.clientX, event.clientY, {
    accept: (element) => element.type === 'mindmap'
  });

  if (hit && hit.nodeId) {
    event.preventDefault();
    mindAddChildFromAction(hit.element.id, hit.nodeId, { edit: true });
    return;
  }

  beginMindmapCreation(world);
  event.preventDefault();
}

/* ---------- Pointer: moving ---------- */

function updateDrag(event) {
  if (!interaction.origins || !interaction.origins.size) return;
  if (!interaction.moved) {
    const dxs = event.clientX - interaction.startClient.x;
    const dys = event.clientY - interaction.startClient.y;
    if (Math.hypot(dxs, dys) < 3) return;
    interaction.moved = true;
    capturePointer(event.pointerId);
  }

  const world = screenToWorld(event.clientX, event.clientY);
  const dx = world.x - interaction.startWorld.x;
  const dy = world.y - interaction.startWorld.y;

  for (const [id, origin] of interaction.origins) {
    const element = getElement(id);
    if (!element) continue;
    if (element.type === 'line') {
      element.x1 = origin.x1 + dx;
      element.y1 = origin.y1 + dy;
      element.x2 = origin.x2 + dx;
      element.y2 = origin.y2 + dy;
    } else {
      element.x = origin.x + dx;
      element.y = origin.y + dy;
    }
  }

  renderCanvas();
  renderOverlay();
}

function updateMarquee(event) {
  const dxs = event.clientX - interaction.startClient.x;
  const dys = event.clientY - interaction.startClient.y;
  if (!interaction.moved && Math.hypot(dxs, dys) >= 3) interaction.moved = true;
  interaction.currentWorld = screenToWorld(event.clientX, event.clientY);
  renderOverlay();
}

function updateResize(event) {
  const element = getElement(interaction.id);
  if (!element) return;
  const world = screenToWorld(event.clientX, event.clientY);
  const dx = world.x - interaction.startWorld.x;
  const dy = world.y - interaction.startWorld.y;
  const handle = interaction.handle;
  const orig = interaction.orig;

  if (orig.type === 'text' || orig.type === 'filelink' || orig.type === 'markdown' || orig.type === 'todo') {
    const minW =
      orig.type === 'filelink'
        ? 180
        : orig.type === 'markdown'
          ? MARKDOWN_MIN_WIDTH
          : orig.type === 'todo'
            ? TODO_MIN_WIDTH
            : 80;
    let nextW = orig.w;
    let nextX = orig.x;
    if (handle === 'e') nextW = Math.max(minW, orig.w + dx);
    else if (handle === 'w') {
      nextW = Math.max(minW, orig.w - dx);
      nextX = orig.x + orig.w - nextW;
    }
    element.x = nextX;
    element.w = nextW;
    if (orig.type === 'text') syncTextElement(element);
    else if (orig.type === 'markdown') syncMarkdownElement(element);
    else if (orig.type === 'todo') syncTodoElement(element);
    else element.h = orig.h;
  } else {
    const minW = orig.type === 'table' ? 160 : orig.type === 'ink' ? 12 : 30;
    const minH = orig.type === 'table' ? 80 : orig.type === 'ink' ? 12 : 24;
    let nextX = orig.x;
    let nextY = orig.y;
    let nextW = orig.w;
    let nextH = orig.h;

    if (handle.includes('e')) nextW = Math.max(minW, orig.w + dx);
    if (handle.includes('w')) {
      nextW = Math.max(minW, orig.w - dx);
      nextX = orig.x + orig.w - nextW;
    }
    if (handle.includes('s')) nextH = Math.max(minH, orig.h + dy);
    if (handle.includes('n')) {
      nextH = Math.max(minH, orig.h - dy);
      nextY = orig.y + orig.h - nextH;
    }

    element.x = nextX;
    element.y = nextY;
    element.w = nextW;
    element.h = nextH;

    if (orig.type === 'ink') {
      const sx = nextW / orig.w;
      const sy = nextH / orig.h;
      element.points = orig.points.map(([px, py]) => [round2(px * sx), round2(py * sy)]);
    }
  }

  interaction.moved = true;
  renderCanvas();
  renderOverlay();
}

function updateLineEndpointDrag(event) {
  if (!interaction.moved) {
    const dxs = event.clientX - interaction.startClient.x;
    const dys = event.clientY - interaction.startClient.y;
    if (Math.hypot(dxs, dys) < 3) return;
    interaction.moved = true;
    const line = getElement(interaction.id);
    if (line) {
      if (interaction.which === 'start') {
        line.startId = null;
        line.startNodeId = null;
      } else {
        line.endId = null;
        line.endNodeId = null;
      }
    }
    capturePointer(event.pointerId);
  }

  const line = getElement(interaction.id);
  if (!line) return;
  const world = screenToWorld(event.clientX, event.clientY);
  if (interaction.which === 'start') {
    line.x1 = world.x;
    line.y1 = world.y;
  } else {
    line.x2 = world.x;
    line.y2 = world.y;
  }

  const otherId = interaction.which === 'start' ? line.endId : line.startId;
  const candidate = findAttachCandidate(event.clientX, event.clientY, [line.id, otherId]);
  interaction.candidateId = candidate ? candidate.element.id : null;
  interaction.candidateNodeId = candidate ? candidate.nodeId || null : null;
  renderCanvas();
  renderOverlay();
}

function updateElementConnection(event) {
  if (!interaction.moved) {
    const dxs = event.clientX - interaction.startClient.x;
    const dys = event.clientY - interaction.startClient.y;
    if (Math.hypot(dxs, dys) < 3) return;
    interaction.moved = true;
    capturePointer(event.pointerId);
  }

  const line = getElement(interaction.id);
  if (!line) return;
  const world = screenToWorld(event.clientX, event.clientY);
  line.x2 = world.x;
  line.y2 = world.y;
  const candidate = findAttachCandidate(event.clientX, event.clientY, [line.id, interaction.sourceId]);
  line.endId = candidate ? candidate.element.id : null;
  line.endNodeId = candidate ? candidate.nodeId || null : null;
  interaction.candidateId = candidate ? candidate.element.id : null;
  interaction.candidateNodeId = candidate ? candidate.nodeId || null : null;
  renderCanvas();
  renderOverlay();
}

function updateShapeOrTableDraw(event) {
  if (!interaction.moved) {
    const dxs = event.clientX - interaction.startClient.x;
    const dys = event.clientY - interaction.startClient.y;
    if (Math.hypot(dxs, dys) < 3) return;
    interaction.moved = true;
    capturePointer(event.pointerId);
  }

  const element = getElement(interaction.id);
  if (!element) return;
  const world = screenToWorld(event.clientX, event.clientY);
  interaction.currentWorld = world;
  const x = Math.min(interaction.startWorld.x, world.x);
  const y = Math.min(interaction.startWorld.y, world.y);
  const w = Math.max(2, Math.abs(world.x - interaction.startWorld.x));
  const h = Math.max(2, Math.abs(world.y - interaction.startWorld.y));
  element.x = x;
  element.y = y;
  element.w = w;
  element.h = h;
  renderCanvas();
  renderOverlay();
}

function updateLineDraft(event) {
  const line = getElement(interaction.id);
  if (!line) return;
  const dxs = event.clientX - interaction.startClient.x;
  const dys = event.clientY - interaction.startClient.y;
  if (!interaction.moved && Math.hypot(dxs, dys) >= 4) interaction.moved = true;
  const world = screenToWorld(event.clientX, event.clientY);
  line.x2 = world.x;
  line.y2 = world.y;
  const candidate = findAttachCandidate(event.clientX, event.clientY, [line.id, interaction.startId]);
  line.endId = candidate ? candidate.element.id : null;
  line.endNodeId = candidate ? candidate.nodeId || null : null;
  interaction.candidateId = candidate ? candidate.element.id : null;
  interaction.candidateNodeId = candidate ? candidate.nodeId || null : null;
  renderCanvas();
  renderOverlay();
}

function updateInkDraw(event) {
  const element = getElement(interaction.id);
  if (!element) return;
  const world = screenToWorld(event.clientX, event.clientY);
  const threshold = 1.2 / Math.max(0.2, state.view.scale);
  if (Math.hypot(world.x - interaction.lastWorld.x, world.y - interaction.lastWorld.y) < threshold) return;
  element.points.push([world.x, world.y]);
  interaction.lastWorld = world;
  renderCanvas();
}

function updatePan(event) {
  const dx = event.clientX - interaction.startClient.x;
  const dy = event.clientY - interaction.startClient.y;
  if (!interaction.moved && Math.hypot(dx, dy) >= 2) interaction.moved = true;
  state.view.x = interaction.startView.x + dx;
  state.view.y = interaction.startView.y + dy;
  applyViewport();
}

function onPointerMove(event) {
  if (app.tablePlacement) {
    updateTablePlacementPosition(event.clientX, event.clientY);
    return;
  }
  if (!interaction) return;
  if (interaction.pointerId != null && event.pointerId !== interaction.pointerId) return;

  switch (interaction.kind) {
    case 'pan':
      updatePan(event);
      break;
    case 'drag':
      updateDrag(event);
      break;
    case 'marquee':
      updateMarquee(event);
      break;
    case 'resize':
      updateResize(event);
      break;
    case 'line-end':
      updateLineEndpointDrag(event);
      break;
    case 'element-connect':
      updateElementConnection(event);
      break;
    case 'draw-ink':
      updateInkDraw(event);
      break;
    case 'draw-shape':
    case 'draw-table':
      updateShapeOrTableDraw(event);
      break;
    case 'draw-line':
      updateLineDraft(event);
      break;
    case 'erase': {
      const last = interaction.lastClient;
      if (Math.hypot(event.clientX - last.x, event.clientY - last.y) < 4) break;
      interaction.lastClient = { x: event.clientX, y: event.clientY };
      eraseAtClient(event.clientX, event.clientY);
      break;
    }
    default:
      break;
  }
}

/* ---------- Pointer: finishing ---------- */

function finishDrag() {
  const moved = interaction.moved;
  const pendingCollapse = interaction.pendingCollapse;
  interaction = null;
  if (moved) {
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
  } else if (pendingCollapse) {
    state.selectedIds = [pendingCollapse];
    renderOverlay();
    renderInspector();
    updateHint();
  }
}

function finishMarquee() {
  const it = interaction;
  interaction = null;
  if (!it.moved) {
    state.selectedIds = it.additive ? it.baseSelection.filter((id) => getElement(id)) : [];
    state.activeMind = null;
  } else {
    const x = Math.min(it.startWorld.x, it.currentWorld.x);
    const y = Math.min(it.startWorld.y, it.currentWorld.y);
    const w = Math.abs(it.currentWorld.x - it.startWorld.x);
    const h = Math.abs(it.currentWorld.y - it.startWorld.y);
    const rect = { x, y, w, h };
    const hits = state.elements
      .filter((element) => boundsIntersect(boundsOf(element), rect))
      .map((element) => element.id);
    const base = it.additive ? it.baseSelection : [];
    state.selectedIds = Array.from(new Set([...base, ...hits]));
    state.activeMind = null;
  }
  renderOverlay();
  renderInspector();
  updateHint();
}

function finishResize() {
  const moved = interaction.moved;
  interaction = null;
  if (moved) {
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
  }
}

function lineMissingEndpoint(line) {
  if (!line || line.type !== 'line') return null;
  if (!line.startId && !line.endId) return 'both';
  if (!line.startId) return 'start';
  if (!line.endId) return 'end';
  return null;
}

function removeUnattachedLine(line, { commit = true } = {}) {
  if (!line || !lineMissingEndpoint(line)) return false;
  removeElementsDeep([line.id]);
  state.selectedIds = state.selectedIds.filter((id) => id !== line.id);
  renderAll();
  syncBoardChrome();
  renderInspector();
  if (commit) pushHistory();
  return true;
}

function openPendingLineEndpoint(line) {
  const missing = lineMissingEndpoint(line);
  if (missing !== 'start' && missing !== 'end') return false;
  openConnectorShapeMenu({
    lineId: line.id,
    which: missing,
    world: missing === 'start'
      ? { x: line.x1, y: line.y1 }
      : { x: line.x2, y: line.y2 }
  });
  return true;
}

function finishLineEndpoint() {
  const it = interaction;
  interaction = null;
  const line = getElement(it.id);
  if (!line) {
    renderAll();
    return;
  }

  if (!it.moved) {
    const index = state.elements.findIndex((element) => element.id === it.id);
    if (index >= 0) state.elements[index] = deepClone(it.orig);
    renderAll();
    return;
  }

  if (it.candidateId) {
    const otherId = it.which === 'start' ? line.endId : line.startId;
    if (it.candidateId !== otherId) {
      if (it.which === 'start') {
        line.startId = it.candidateId;
        line.startNodeId = it.candidateNodeId || null;
      } else {
        line.endId = it.candidateId;
        line.endNodeId = it.candidateNodeId || null;
      }
    }
  }
  if (line.startId && line.startId === line.endId) {
    line.endId = null;
    line.endNodeId = null;
  }

  const missing = lineMissingEndpoint(line);
  if (missing === 'both') {
    removeUnattachedLine(line, { commit: true });
    return;
  }
  renderAll();
  syncBoardChrome();
  renderInspector();
  if (missing) openPendingLineEndpoint(line);
  else pushHistory();
}

function finishElementConnection() {
  const it = interaction;
  interaction = null;
  const line = getElement(it.id);
  if (!line) {
    renderAll();
    return;
  }

  if (!it.moved) {
    const source = getElement(it.sourceId);
    state.elements = state.elements.filter((element) => element.id !== it.id);
    state.tool = 'select';
    state.selectedIds = source ? [source.id] : [];
    state.activeMind = null;
    if (app.svg) app.svg.dataset.tool = 'select';
    renderAll();
    syncBoardChrome();
    renderInspector();
    return;
  }

  if (it.candidateId) {
    line.endId = it.candidateId;
    line.endNodeId = it.candidateNodeId || null;
  } else {
    line.endId = null;
    line.endNodeId = null;
  }
  if (line.startId && line.startId === line.endId) {
    line.endId = null;
    line.endNodeId = null;
  }

  state.tool = 'select';
  state.selectedIds = [line.id];
  state.activeMind = null;
  state.editing = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  const missing = lineMissingEndpoint(line);
  if (missing === 'both') {
    removeUnattachedLine(line, { commit: true });
    return;
  }
  renderAll();
  syncBoardChrome();
  renderInspector();
  if (missing) openPendingLineEndpoint(line);
  else pushHistory();
}

function setConnectorShapesError(message) {
  if (!app.connectorShapesError) return;
  app.connectorShapesError.textContent = message;
  app.connectorShapesError.hidden = !message;
}

function renderConnectorShapeMenu() {
  if (!app.connectorMenuGrid) return;
  const ids = normalizeConnectorShapeIds(app.connectorShapeIds);
  app.connectorMenuGrid.innerHTML = ids.map((shape) => {
    const name = SHAPE_DEFS[shape].name;
    return `<button type="button" class="shape-opt connector-shape-option" role="menuitem" data-connector-shape="${shape}" title="${escapeAttr(name)}">
      <span class="shape-preview">${shapePreviewSVG(shape)}</span><span>${escapeHTML(name)}</span>
    </button>`;
  }).join('');
}

function positionConnectorShapeMenu() {
  const context = app.connectorMenuContext;
  if (!app.connectorMenu || !context || app.connectorMenu.hidden) return;
  const local = worldToLocal(context.world.x, context.world.y);
  const svgRect = app.svg.getBoundingClientRect();
  const clientX = svgRect.left + local.x;
  const clientY = svgRect.top + local.y;
  const width = app.connectorMenu.offsetWidth || 272;
  const height = app.connectorMenu.offsetHeight || 300;
  const margin = 12;
  const gap = 14;
  const leftBound = svgRect.left + margin;
  const rightBound = svgRect.right - margin;
  const topBound = svgRect.top + margin;
  const bottomBound = svgRect.bottom - margin;
  let left = clientX + gap;
  let top = clientY + gap;
  if (left + width > rightBound) left = clientX - width - gap;
  if (left < leftBound) left = leftBound;
  if (left + width > rightBound) left = Math.max(leftBound, rightBound - width);
  if (top + height > bottomBound) top = clientY - height - gap;
  if (top < topBound) top = topBound;
  if (top + height > bottomBound) top = Math.max(topBound, bottomBound - height);
  app.connectorMenu.style.left = `${Math.round(left)}px`;
  app.connectorMenu.style.top = `${Math.round(top)}px`;
}

function openConnectorShapeMenu(context) {
  if (!app.connectorMenu || !context) return;
  const line = getElement(context.lineId);
  if (!line) return;
  const which = context.which === 'start' ? 'start' : 'end';
  if (which === 'start' ? line.startId : line.endId) return;
  const world = context.world || (which === 'start'
    ? { x: line.x1, y: line.y1 }
    : { x: line.x2, y: line.y2 });
  closeShapeContextMenu();
  closeCommentMenu();
  closeFileMenu();
  closeBoardLibraryMenu();
  closeShapeFlyout();
  closeCanvasCreateMenus();
  app.connectorMenuContext = { lineId: line.id, which, world };
  renderConnectorShapeMenu();
  app.connectorMenu.hidden = false;
  app.connectorMenu.style.left = '0px';
  app.connectorMenu.style.top = '0px';
  app.connectorMenu.scrollTop = 0;
  positionConnectorShapeMenu();
}

function closeConnectorShapeMenu() {
  if (!app.connectorMenu) return;
  const context = app.connectorMenuContext;
  app.connectorMenu.hidden = true;
  app.connectorMenuContext = null;
  if (!context) return;
  const line = getElement(context.lineId);
  if (!line || !lineMissingEndpoint(line)) return;
  removeUnattachedLine(line, { commit: true });
}

function createConnectorTargetShape(shapeId, context) {
  if (!SHAPE_DEFS[shapeId] || !context) return;
  const line = getElement(context.lineId);
  if (!line) {
    closeConnectorShapeMenu();
    return;
  }
  const which = context.which === 'start' ? 'start' : 'end';
  if (which === 'start' ? line.startId : line.endId) {
    closeConnectorShapeMenu();
    return;
  }
  const [width, height] = SHAPE_DEFAULT_SIZES[shapeId] || SHAPE_DEFAULT_SIZES.process;
  const shape = createShapeElement(shapeId, context.world.x - width / 2, context.world.y - height / 2, width, height);
  state.elements.push(shape);
  if (which === 'start') {
    line.startId = shape.id;
    line.startNodeId = null;
  } else {
    line.endId = shape.id;
    line.endNodeId = null;
  }
  closeConnectorShapeMenu();
  state.tool = 'select';
  state.selectedIds = [shape.id];
  state.activeMind = null;
  state.editing = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
  revealWorldRect(boundsOf(shape), { left: 92, right: 56, top: 36, bottom: 72 });
}

function onConnectorShapeMenuClick(event) {
  const button = event.target.closest?.('[data-connector-shape]');
  if (!button || !app.connectorMenuGrid || !app.connectorMenuGrid.contains(button)) return;
  const context = app.connectorMenuContext;
  if (!context) return;
  event.preventDefault();
  createConnectorTargetShape(button.getAttribute('data-connector-shape'), context);
}

function renderConnectorShapesSettings(selectedIds = app.connectorShapeIds) {
  if (!app.connectorShapesList) return;
  const selected = new Set(normalizeConnectorShapeIds(selectedIds));
  app.connectorShapesList.innerHTML = SHAPE_GROUPS.map((group) => `<div class="shape-group">
    <div class="shape-group-head"><span>${escapeHTML(group.title)}</span><span>${escapeHTML(group.hint)}</span></div>
    <div class="shape-grid">${group.items.map((shape) => {
      const active = selected.has(shape);
      const name = SHAPE_DEFS[shape].name;
      return `<button type="button" class="shape-opt connector-shape-toggle${active ? ' active' : ''}" data-connector-setting-shape="${shape}" aria-pressed="${active ? 'true' : 'false'}" title="${escapeAttr(name)}">
        <span class="shape-preview">${shapePreviewSVG(shape)}</span><span>${escapeHTML(name)}</span>
      </button>`;
    }).join('')}</div>
  </div>`).join('');
}

function openConnectorShapesModal() {
  if (!app.connectorShapesModal) return;
  if (state.editing) finishEditing(true);
  closeFileMenu();
  closeBoardLibraryMenu();
  closeShapeContextMenu();
  closeCommentMenu();
  closeShapeFlyout();
  closeCanvasCreateMenus();
  renderConnectorShapesSettings();
  setConnectorShapesError('');
  app.connectorShapesModal.hidden = false;
  requestAnimationFrame(() => {
    if (!app.connectorShapesModal || app.connectorShapesModal.hidden) return;
    app.connectorShapesSave.focus({ preventScroll: true });
  });
}

function closeConnectorShapesModal() {
  if (!app.connectorShapesModal || app.connectorShapesModal.hidden) return;
  app.connectorShapesModal.hidden = true;
  setConnectorShapesError('');
}

function onConnectorShapesListClick(event) {
  const button = event.target.closest?.('[data-connector-setting-shape]');
  if (!button || !app.connectorShapesList.contains(button)) return;
  event.preventDefault();
  const active = !button.classList.contains('active');
  button.classList.toggle('active', active);
  button.setAttribute('aria-pressed', active ? 'true' : 'false');
  setConnectorShapesError('');
}

function resetConnectorShapesSettings() {
  const defaults = new Set(DEFAULT_CONNECTOR_SHAPE_IDS);
  app.connectorShapesList.querySelectorAll('[data-connector-setting-shape]').forEach((button) => {
    const active = defaults.has(button.getAttribute('data-connector-setting-shape'));
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  setConnectorShapesError('');
}

function saveConnectorShapesSettings() {
  const selected = [...app.connectorShapesList.querySelectorAll('[data-connector-setting-shape].active')]
    .map((button) => button.getAttribute('data-connector-setting-shape'));
  if (!selected.length) {
    setConnectorShapesError('至少保留一种常用形状。');
    return;
  }
  app.connectorShapeIds = normalizeConnectorShapeIds(selected);
  writeConnectorShapeIds(app.connectorShapeIds);
  closeConnectorShapesModal();
  if (app.connectorMenu && !app.connectorMenu.hidden) {
    const line = app.connectorMenuContext ? getElement(app.connectorMenuContext.lineId) : null;
    if (line) {
      renderConnectorShapeMenu();
      positionConnectorShapeMenu();
    } else {
      closeConnectorShapeMenu();
    }
  }
  renderInspector();
  showToast('已更新连线终点形状');
}

function finishShapeDraw() {
  const it = interaction;
  interaction = null;
  const element = getElement(it.id);
  if (!element) {
    renderAll();
    return;
  }
  const [defaultW, defaultH] = SHAPE_DEFAULT_SIZES[element.shape] || SHAPE_DEFAULT_SIZES.process;

  if (!it.moved) {
    element.x = it.startWorld.x - defaultW / 2;
    element.y = it.startWorld.y - defaultH / 2;
    element.w = defaultW;
    element.h = defaultH;
  } else {
    if (element.w < 12 && element.h < 12) {
      element.x = it.startWorld.x - defaultW / 2;
      element.y = it.startWorld.y - defaultH / 2;
      element.w = defaultW;
      element.h = defaultH;
    } else {
      element.w = Math.max(36, element.w);
      element.h = Math.max(28, element.h);
    }
  }

  state.tool = 'select';
  state.selectedIds = [element.id];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function finishTableDraw() {
  const it = interaction;
  interaction = null;
  const element = getElement(it.id);
  if (!element) {
    renderAll();
    return;
  }
  const defaultW = TABLE_DEFAULT_SIZE.width;
  const defaultH = TABLE_DEFAULT_SIZE.height;

  if (!it.moved) {
    element.x = it.startWorld.x - defaultW / 2;
    element.y = it.startWorld.y - defaultH / 2;
    element.w = defaultW;
    element.h = defaultH;
  } else {
    if (element.w < 16 && element.h < 16) {
      element.x = it.startWorld.x - defaultW / 2;
      element.y = it.startWorld.y - defaultH / 2;
      element.w = defaultW;
      element.h = defaultH;
    } else {
      element.w = Math.max(180, element.w);
      element.h = Math.max(90, element.h);
    }
  }

  state.tool = 'select';
  state.selectedIds = [element.id];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  renderAll();
  syncBoardChrome();
  pushHistory();
  renderInspector();
}

function finishLineDraw(event) {
  if (event) {
    const line = getElement(interaction.id);
    if (line) updateLineDraft(event);
  }
  const it = interaction;
  interaction = null;
  const line = getElement(it.id);
  if (!line) {
    renderAll();
    return;
  }

  if (!it.moved) {
    state.elements = state.elements.filter((element) => element.id !== it.id);
    renderAll();
    return;
  }

  if (line.startId && line.startId === line.endId) {
    line.endId = null;
    line.endNodeId = null;
  }
  state.tool = 'select';
  state.selectedIds = [line.id];
  state.activeMind = null;
  if (app.svg) app.svg.dataset.tool = 'select';
  const missing = lineMissingEndpoint(line);
  if (missing === 'both') {
    removeUnattachedLine(line, { commit: false });
    return;
  }
  renderAll();
  syncBoardChrome();
  renderInspector();
  if (missing) openPendingLineEndpoint(line);
  else pushHistory();
}

function finishInkDraw() {
  const it = interaction;
  interaction = null;
  const element = getElement(it.id);
  if (!element) {
    renderAll();
    return;
  }
  normalizeInkElement(element);
  renderAll();
  syncBoardChrome();
  pushHistory();
  updateHistoryButtons();
}

function finishErase() {
  const changed = interaction.changed;
  interaction = null;
  if (changed) {
    sanitizeSelection();
    renderAll();
    syncBoardChrome();
    pushHistory();
    renderInspector();
  }
}

function finishInteraction(event) {
  if (!interaction) return;
  if (interaction.pointerId != null && event && event.pointerId !== interaction.pointerId) return;
  const kind = interaction.kind;
  const pointerId = interaction.pointerId;

  switch (kind) {
    case 'pan':
      if (!interaction.moved) {
        document.body.classList.remove('is-panning');
        interaction = null;
        return;
      }
      document.body.classList.remove('is-panning');
      interaction = null;
      scheduleSave();
      break;
    case 'drag':
      finishDrag();
      break;
    case 'marquee':
      finishMarquee();
      break;
    case 'resize':
      finishResize();
      break;
    case 'line-end':
      finishLineEndpoint();
      break;
    case 'element-connect':
      finishElementConnection();
      break;
    case 'draw-ink':
      finishInkDraw();
      break;
    case 'draw-shape':
      finishShapeDraw();
      break;
    case 'draw-table':
      finishTableDraw();
      break;
    case 'draw-line':
      finishLineDraw(event);
      break;
    case 'erase':
      finishErase();
      break;
    default:
      interaction = null;
      break;
  }

  releasePointer(pointerId);
}

function cancelInteraction() {
  if (!interaction) return;
  const it = interaction;
  const pointerId = it.pointerId;
  interaction = null;
  document.body.classList.remove('is-panning');

  if (it.kind === 'pan') {
    state.view = { ...it.startView };
    applyViewport();
  } else if (it.kind === 'drag') {
    for (const [id, origin] of it.origins || []) {
      const element = getElement(id);
      if (!element) continue;
      if (element.type === 'line') {
        element.x1 = origin.x1;
        element.y1 = origin.y1;
        element.x2 = origin.x2;
        element.y2 = origin.y2;
      } else {
        element.x = origin.x;
        element.y = origin.y;
      }
    }
    renderAll();
  } else if (it.kind === 'resize' || it.kind === 'line-end') {
    const index = state.elements.findIndex((element) => element.id === it.id);
    if (index >= 0) state.elements[index] = deepClone(it.orig);
    renderAll();
  } else if (it.kind === 'element-connect') {
    const source = getElement(it.sourceId);
    state.elements = state.elements.filter((element) => element.id !== it.id);
    state.selectedIds = source ? [source.id] : [];
    state.tool = 'select';
    if (app.svg) app.svg.dataset.tool = 'select';
    renderAll();
    syncBoardChrome();
    renderInspector();
  } else if (it.kind === 'marquee') {
    state.selectedIds = it.additive ? it.baseSelection.filter((id) => getElement(id)) : [];
    state.activeMind = null;
    renderAll();
    renderInspector();
    updateHint();
  } else if (it.kind === 'erase') {
    if (it.changed) {
      sanitizeSelection();
      renderAll();
      syncBoardChrome();
      pushHistory();
      renderInspector();
    }
  } else if (it.kind === 'draw-ink' || it.kind === 'draw-shape' || it.kind === 'draw-table' || it.kind === 'draw-line') {
    state.elements = state.elements.filter((element) => element.id !== it.id);
    sanitizeSelection();
    renderAll();
    syncBoardChrome();
    renderInspector();
  }

  releasePointer(pointerId);
}

function onPointerUp(event) {
  if (!interaction) return;
  finishInteraction(event);
}

function onPointerCancel(event) {
  if (!interaction) return;
  if (interaction.pointerId != null && event.pointerId !== interaction.pointerId) return;
  cancelInteraction();
}

function onCanvasClick(event) {
  if (event.button !== 0 || spaceDown) return;
  if (app.commentModal && !app.commentModal.hidden) return;
  const todoToggle = event.target.closest?.('[data-todo-toggle]');
  if (todoToggle) {
    event.preventDefault();
    toggleTodoItem(todoToggle.dataset.todoId, todoToggle.dataset.todoItem);
    return;
  }
  if (state.tool === 'comment') {
    const hit = hitAtClient(event.clientX, event.clientY);
    const world = screenToWorld(event.clientX, event.clientY);
    event.preventDefault();
    openCommentModal({
      mode: 'create',
      world,
      targetId: hit && hit.element ? hit.element.id : null,
      targetNodeId: hit && hit.element && hit.element.type === 'mindmap'
        ? resolveMindCommentNodeId(hit.element, hit.nodeId, world)
        : null
    });
    return;
  }
  if (state.tool === 'todo') {
    event.preventDefault();
    openTodoModal({ mode: 'create', world: screenToWorld(event.clientX, event.clientY) });
  }
}

function onDoubleClick(event) {
  if (state.tool !== 'select' || state.editing) return;
  if (event.target.closest?.('[data-comment-id]') || (app.commentModal && !app.commentModal.hidden)) return;
  if (event.target.closest?.('#overlay') || event.target.closest?.('[data-handle]') || event.target.closest?.('[data-action]')) return;
  if (event.target.closest?.('[data-todo-toggle]')) return;
  const hit = hitAtClient(event.clientX, event.clientY);
  if (!hit) {
    event.preventDefault();
    beginTextCreation(screenToWorld(event.clientX, event.clientY));
    return;
  }
  const element = hit.element;

  if (element.type === 'filelink') {
    event.preventDefault();
    openFileLinkElement(element);
  } else if (element.type === 'markdown') {
    event.preventDefault();
    openMarkdownEditModal(element);
  } else if (element.type === 'todo') {
    event.preventDefault();
    openTodoModal({ mode: 'edit', elementId: element.id });
  } else if (element.type === 'shape' || element.type === 'text') {
    event.preventDefault();
    beginEditing({ elementId: element.id, kind: element.type });
  } else if (element.type === 'table') {
    event.preventDefault();
    const world = screenToWorld(event.clientX, event.clientY);
    const cellW = element.w / element.cols;
    const cellH = element.h / element.rows;
    const row = clamp(Math.floor((world.y - element.y) / cellH), 0, element.rows - 1);
    const col = clamp(Math.floor((world.x - element.x) / cellW), 0, element.cols - 1);
    beginEditing({ elementId: element.id, kind: 'table', row, col });
  } else if (element.type === 'mindmap' && hit.nodeId) {
    event.preventDefault();
    beginEditing({ elementId: element.id, kind: 'mind', nodeId: hit.nodeId });
  }
}

/* ---------- Keyboard ---------- */

function canvasHasKeyboardContext() {
  const active = document.activeElement;
  return active === app.svg || active === document.body || active === document.documentElement;
}

function nudgeSelection(dx, dy) {
  const selected = selectionMovementElements(getSelectedElements());
  let changed = false;
  for (const element of selected) {
    if (element.type === 'line') {
      if (element.startId || element.endId) continue;
      element.x1 += dx;
      element.y1 += dy;
      element.x2 += dx;
      element.y2 += dy;
      changed = true;
    } else {
      element.x += dx;
      element.y += dy;
      changed = true;
    }
  }
  if (!changed) return;
  renderAll();
  syncBoardChrome();
  pushHistory();
}

function onKeyDown(event) {
  if (event.isComposing || event.keyCode === 229) return;

  if (app.userModal && !app.userModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (userIndex.users.length) closeUserModal();
    }
    return;
  }

  if (app.tablePlacement && event.key === 'Escape') {
    event.preventDefault();
    cancelTablePlacement({ switchToSelect: true });
    return;
  }

  if (app.helpModal && !app.helpModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeHelpModal();
    }
    return;
  }

  if (app.linkModal && !app.linkModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLinkModal();
    }
    return;
  }

  if (app.markdownModal && !app.markdownModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMarkdownModal();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      submitMarkdownModal();
      return;
    }
    return;
  }

  if (app.commentModal && !app.commentModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCommentModal();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      submitCommentModal();
      return;
    }
    return;
  }

  if (app.todoModal && !app.todoModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeTodoModal();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      submitTodoModal();
      return;
    }
    return;
  }

  if (app.connectorShapesModal && !app.connectorShapesModal.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeConnectorShapesModal();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      saveConnectorShapesSettings();
      return;
    }
    return;
  }

  if (app.connectorMenu && !app.connectorMenu.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeConnectorShapeMenu();
      return;
    }
    closeConnectorShapeMenu();
  }

  if (app.canvasShapePicker && !app.canvasShapePicker.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCanvasShapePicker();
      return;
    }
    closeCanvasShapePicker();
  }

  if (app.canvasMenu && !app.canvasMenu.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCanvasContextMenu();
      return;
    }
    closeCanvasContextMenu();
  }

  if (app.boardLibraryMenu && !app.boardLibraryMenu.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeBoardLibraryMenu();
      return;
    }
    closeBoardLibraryMenu();
  }

  if (app.commentMenu && !app.commentMenu.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCommentMenu();
      return;
    }
    closeCommentMenu();
  }

  if (app.contextMenu && !app.contextMenu.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeShapeContextMenu();
      return;
    }
    closeShapeContextMenu();
  }

  if (event.key === 'Escape') {
    if (app.editor) return;
    if (!app.fileMenu.hidden) {
      closeFileMenu();
      return;
    }
    if (isShapeFlyoutOpen()) {
      closeShapeFlyout();
      return;
    }
    if (isTableFlyoutOpen()) {
      closeTableFlyout();
      return;
    }
    if (document.activeElement === app.title) {
      app.title.blur();
      return;
    }
  }

  if (isTypingTarget(event.target)) return;

  if (interaction) {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelInteraction();
    }
    return;
  }

  const modifier = event.ctrlKey || event.metaKey;

  if (event.code === 'Space' && !modifier && !event.altKey) {
    event.preventDefault();
    if (!spaceDown) {
      spaceDown = true;
      document.body.classList.add('space-pan');
      closeFileMenu();
      closeShapeFlyout();
      closeTableFlyout();
    }
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    if (state.tool !== 'select') {
      switchTool('select');
    } else if (state.selectedIds.length) {
      clearSelectionAndRefresh();
    }
    return;
  }

  if (modifier) {
    const key = event.key.toLowerCase();
    if (key === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if (key === 'y') {
      event.preventDefault();
      redo();
      return;
    }
    if (key === 'd') {
      event.preventDefault();
      duplicateSelection();
      return;
    }
    if (key === 'c') {
      if (state.selectedIds.length) {
        event.preventDefault();
        copySelection();
      }
      return;
    }
    if (key === 'v') {
      if (clipboard && clipboard.length) {
        event.preventDefault();
        pasteClipboard();
      }
      return;
    }
    if (key === 'a') {
      event.preventDefault();
      selectAll();
      return;
    }
    if (key === 's') {
      event.preventDefault();
      const saved = saveNow();
      showToast(saved ? '已保存到本机浏览器' : '保存失败，浏览器可能禁用了本地存储');
      return;
    }
    return;
  }

  if (event.shiftKey && event.code === 'Digit1') {
    event.preventDefault();
    fitFromButton();
    return;
  }

  if (event.key === '?') {
    event.preventDefault();
    openHelpModal();
    return;
  }

  if (event.key === 'Delete' || event.key === 'Backspace') {
    if (state.selectedIds.length) {
      event.preventDefault();
      deleteSelection();
    }
    return;
  }

  if (event.key.startsWith('Arrow')) {
    if (!state.selectedIds.length) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    nudgeSelection(dx, dy);
    return;
  }

  if (event.key.toLowerCase() === 'f') {
    event.preventDefault();
    openLinkInsertModal();
    return;
  }

  if (event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openMarkdownInsertModal();
    return;
  }

  const selectedMind = getSelectedMind();
  if (selectedMind && canvasHasKeyboardContext() && (event.key === 'Tab' || event.key === 'Enter')) {
    if (event.shiftKey) return;
    event.preventDefault();
    const context = getActiveMindContext(selectedMind, true);
    if (!context) return;
    if (event.key === 'Tab') mindAddChildFromAction(selectedMind.id, context.node.id, { edit: true });
    else mindAddSiblingFromAction(selectedMind.id, context.node.id, { edit: true });
    return;
  }

  const tool = TOOL_KEYS[event.key.toLowerCase()];
  if (tool) {
    event.preventDefault();
    switchTool(tool);
    if (tool === 'table') openTableFlyout();
  }
}

function onKeyUp(event) {
  if (event.code === 'Space') {
    if (spaceDown) {
      spaceDown = false;
      document.body.classList.remove('space-pan');
    }
  }
}

/* ---------- Export / import ---------- */

function safeFileName() {
  const raw = String(state.title || '墨板白板')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .trim()
    .slice(0, 44);
  return raw || '墨板白板';
}

function exportBackgroundMarkup(viewBox) {
  const paper = validColor(state.backgroundColor, CANVAS_BG_DEFAULT, false);
  const pattern = canvasPatternColors(paper);
  const base = `<rect x="${fmt(viewBox.x)}" y="${fmt(viewBox.y)}" width="${fmt(viewBox.w)}" height="${fmt(viewBox.h)}" fill="${escapeAttr(paper)}"/>`;
  if (state.background === 'dots') {
    return `<defs><pattern id="moban-dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1.8" cy="1.8" r="1.15" fill="${escapeAttr(pattern.dot)}"/></pattern></defs>${base}<rect x="${fmt(viewBox.x)}" y="${fmt(viewBox.y)}" width="${fmt(viewBox.w)}" height="${fmt(viewBox.h)}" fill="url(#moban-dots)"/>`;
  }
  if (state.background === 'grid') {
    return `<defs><pattern id="moban-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 H 0 V 28" fill="none" stroke="${escapeAttr(pattern.grid)}" stroke-width="1"/></pattern></defs>${base}<rect x="${fmt(viewBox.x)}" y="${fmt(viewBox.y)}" width="${fmt(viewBox.w)}" height="${fmt(viewBox.h)}" fill="url(#moban-grid)"/>`;
  }
  return base;
}

function buildExportSvg(scale = 1) {
  const commentIds = new Set((Array.isArray(state.comments) ? state.comments : []).map((comment) => comment.id));
  const exportElements = state.elements.filter((element) => {
    if (element.type !== 'line') return true;
    return !(commentIds.has(element.startId) || commentIds.has(element.endId));
  });
  const bounds = contentBounds(exportElements);
  if (!bounds) return null;
  const pad = 64;
  const viewBox = {
    x: bounds.x - pad,
    y: bounds.y - pad,
    w: bounds.w + pad * 2,
    h: bounds.h + pad * 2
  };
  const width = Math.max(1, Math.ceil(viewBox.w * scale));
  const height = Math.max(1, Math.ceil(viewBox.h * scale));
  const content = exportElements.map(renderElement).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${fmt(viewBox.x)} ${fmt(viewBox.y)} ${fmt(viewBox.w)} ${fmt(viewBox.h)}" font-family="${escapeAttr(FONT_FAMILY)}">${exportBackgroundMarkup(viewBox)}<g>${content}</g></svg>`;
  return { svg, width, height, viewBox };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function exportSvg() {
  if (state.editing) finishEditing(true);
  const built = buildExportSvg(1);
  if (!built) {
    showToast('画布还是空的，先画点什么吧');
    return;
  }
  downloadBlob(new Blob([built.svg], { type: 'image/svg+xml;charset=utf-8' }), `${safeFileName()}.svg`);
  showToast('SVG 已开始下载');
}

async function exportPng() {
  if (state.editing) finishEditing(true);
  const base = buildExportSvg(1);
  if (!base) {
    showToast('画布还是空的，先画点什么吧');
    return;
  }

  let scale = 2;
  const maxDimension = 4096;
  if (base.width * scale > maxDimension) scale = maxDimension / base.width;
  if (base.height * scale > maxDimension) scale = Math.min(scale, maxDimension / base.height);
  scale = Math.max(0.25, Math.min(scale, 3));
  const built = Math.abs(scale - 1) < 0.0001 ? base : buildExportSvg(scale);

  try {
    const image = new Image();
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(built.svg)}`;
    await new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('image load failed'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = built.width;
    canvas.height = built.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('canvas to blob failed');
    downloadBlob(blob, `${safeFileName()}.png`);
    showToast('PNG 图片已开始下载');
  } catch (error) {
    console.warn('PNG 导出失败：', error);
    showToast('PNG 导出失败，可以改用 SVG 导出');
  }
}

function exportJson() {
  if (state.editing) finishEditing(true);
  const blob = new Blob([JSON.stringify(serializeBoard(), null, 2)], { type: 'application/json;charset=utf-8' });
  downloadBlob(blob, `${safeFileName()}.json`);
  showToast('JSON 已开始下载');
}

async function handleImportFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const raw = JSON.parse(text);
    if (state.editing) finishEditing(true);
    applyImportedData(raw);
  } catch (error) {
    console.warn('导入失败：', error);
    showToast('导入失败：请选择墨板导出的 JSON 文件');
  } finally {
    app.importInput.value = '';
  }
}

/* ---------- Menu actions & popover housekeeping ---------- */

async function handleMenuAction(action) {
  if (action === 'new') {
    closeFileMenu();
    loadBlankBoard();
  } else if (action === 'sample') {
    closeFileMenu();
    loadSampleBoard({ skipConfirm: false });
  } else if (action === 'export-png') {
    closeFileMenu();
    await exportPng();
  } else if (action === 'export-svg') {
    closeFileMenu();
    exportSvg();
  } else if (action === 'export-json') {
    closeFileMenu();
    exportJson();
  } else if (action === 'import-json') {
    closeFileMenu();
    app.importInput.value = '';
    app.importInput.click();
  }
}

function handleDocumentPointerDown(event) {
  const target = event.target;
  const connectorModalOpen = app.connectorShapesModal && !app.connectorShapesModal.hidden;
  if (app.connectorMenu && !app.connectorMenu.hidden && !connectorModalOpen && !(target.closest && target.closest('#connector-shape-menu'))) {
    closeConnectorShapeMenu();
  }
  if (app.canvasMenu && !app.canvasMenu.hidden && !(target.closest && target.closest('#canvas-context-menu'))) {
    closeCanvasContextMenu();
  }
  if (app.canvasShapePicker && !app.canvasShapePicker.hidden && !(target.closest && target.closest('#canvas-shape-picker'))) {
    closeCanvasShapePicker();
  }
  if (app.contextMenu && !app.contextMenu.hidden && !(target.closest && target.closest('#context-menu'))) {
    closeShapeContextMenu();
  }
  if (app.commentMenu && !app.commentMenu.hidden && !(target.closest && target.closest('#comment-context-menu'))) {
    closeCommentMenu();
  }
  if (app.boardLibraryMenu && !app.boardLibraryMenu.hidden && !(target.closest && target.closest('.board-library-wrap'))) {
    closeBoardLibraryMenu();
  }
  if (!app.fileMenu.hidden && !(target.closest && target.closest('.menu-wrap'))) {
    closeFileMenu();
  }
  if (isShapeFlyoutOpen()) {
    const insideFlyout = target.closest && target.closest('#shape-flyout');
    const onShapeButton = target.closest && target.closest('.tool-btn[data-tool="shape"]');
    if (!insideFlyout && !onShapeButton) closeShapeFlyout();
  }
  if (isTableFlyoutOpen()) {
    const insideFlyout = target.closest && target.closest('#table-flyout');
    const onTableButton = target.closest && target.closest('.tool-btn[data-tool="table"]');
    if (!insideFlyout && !onTableButton) closeTableFlyout();
  }
  if (app.helpModal && !app.helpModal.hidden && target === app.helpModal) {
    closeHelpModal();
  }
  if (app.userModal && !app.userModal.hidden && target === app.userModal && userIndex.users.length) {
    closeUserModal();
  }
  if (app.linkModal && !app.linkModal.hidden && target === app.linkModal) {
    closeLinkModal();
  }
  if (app.markdownModal && !app.markdownModal.hidden && target === app.markdownModal) {
    closeMarkdownModal();
  }
  if (app.todoModal && !app.todoModal.hidden && target === app.todoModal) {
    closeTodoModal();
  }
  if (app.connectorShapesModal && !app.connectorShapesModal.hidden && target === app.connectorShapesModal) {
    closeConnectorShapesModal();
  }
  if (app.tablePlacement && !(target.closest && target.closest('#board'))) {
    cancelTablePlacement({ render: true });
  }
}

function handleCommentPopoverOutsidePointerDown(event) {
  if (!app.commentModal || app.commentModal.hidden) return;
  if (event.target.closest?.('#comment-modal')) return;
  closeCommentModal();
}

/* ---------- Event wiring ---------- */

function wireEvents() {
  app.toolRail.addEventListener('click', (event) => {
    const button = event.target.closest('[data-tool]');
    if (!button) return;
    const tool = button.dataset.tool;
    if (tool === 'markdown') {
      openMarkdownInsertModal();
      return;
    }
    if (tool === 'filelink') {
      openLinkInsertModal();
      return;
    }
    if (tool === 'shape') {
      if (state.tool === 'shape') {
        if (isShapeFlyoutOpen()) closeShapeFlyout();
        else openShapeFlyout();
      } else {
        switchTool('shape');
        openShapeFlyout();
      }
      return;
    }
    if (tool === 'table') {
      if (state.tool === 'table') {
        if (isTableFlyoutOpen()) closeTableFlyout();
        else openTableFlyout();
      } else {
        switchTool('table');
        openTableFlyout();
      }
      return;
    }
    switchTool(tool);
  });

  app.shapeFlyout.addEventListener('click', (event) => {
    const button = event.target.closest('[data-shape]');
    if (!button) return;
    const shape = button.dataset.shape;
    if (!SHAPE_DEFS[shape]) return;
    closeShapeFlyout();
    setToolSetting('shape', 'shape', shape, { refresh: false });
    switchTool('shape');
  });

  app.tableFlyout.addEventListener('pointerover', (event) => {
  if (app.tablePicker && app.tablePicker.dragging) return;
    const cell = event.target.closest?.('.table-picker-cell');
    if (!cell || !app.tableFlyout.contains(cell)) return;
    setTablePickerPreview(Number(cell.dataset.tableRow), Number(cell.dataset.tableCol));
  });
  app.tableFlyout.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const cell = event.target.closest?.('.table-picker-cell');
    if (!cell || !app.tableFlyout.contains(cell)) return;
    event.preventDefault();
    app.tablePicker = app.tablePicker || { rows: 1, cols: 1, dragging: false, pointerId: null };
    app.tablePicker.dragging = true;
    app.tablePicker.pointerId = event.pointerId;
    setTablePickerPreview(Number(cell.dataset.tableRow), Number(cell.dataset.tableCol));
  });
  window.addEventListener('pointermove', handleTablePickerPointerMove);
  window.addEventListener('pointerup', handleTablePickerPointerUp);
  window.addEventListener('pointercancel', handleTablePickerPointerUp);

  app.fileBtn.addEventListener('click', () => {
    if (app.fileMenu.hidden) openFileMenu();
    else closeFileMenu();
  });

  app.boardTabs.addEventListener('click', (event) => {
    const closeButton = event.target.closest?.('[data-board-close]');
    if (closeButton) {
      closeBoardTab(closeButton.getAttribute('data-board-close'));
      return;
    }
    const tab = event.target.closest?.('[data-board-switch]');
    if (tab) switchToBoard(tab.getAttribute('data-board-switch'));
  });
  app.boardAdd.addEventListener('click', () => createNewBoardTab());
  app.boardLibraryBtn.addEventListener('click', () => {
    if (app.boardLibraryMenu.hidden) openBoardLibraryMenu();
    else closeBoardLibraryMenu();
  });
  app.boardLibraryMenu.addEventListener('click', (event) => {
    const newButton = event.target.closest?.('[data-board-new]');
    if (newButton) {
      createNewBoardTab();
      return;
    }
    const boardButton = event.target.closest?.('[data-board-open]');
    if (boardButton) openBoardFromLibrary(boardButton.getAttribute('data-board-open'));
  });

  app.fileMenu.addEventListener('click', (event) => {
    const item = event.target.closest('[data-menu-action]');
    if (!item) return;
    handleMenuAction(item.dataset.menuAction);
  });

  app.helpBtn = document.getElementById('help-btn');
  app.helpBtn.addEventListener('click', openHelpModal);
  app.helpClose.addEventListener('click', closeHelpModal);
  app.helpDone.addEventListener('click', closeHelpModal);

  app.userBtn.addEventListener('click', openUserModal);
  app.userClose.addEventListener('click', closeUserModal);
  app.userCreateForm.addEventListener('submit', (event) => {
    event.preventDefault();
    submitUserCreate();
  });
  app.userNameInput.addEventListener('input', () => {
    if (app.userError) app.userError.hidden = true;
  });
  app.userList.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-user-id]');
    if (!button || !app.userList.contains(button)) return;
    switchUser(button.dataset.userId);
  });

  app.linkClose.addEventListener('click', closeLinkModal);
  app.linkCancel.addEventListener('click', closeLinkModal);
  app.linkConfirm.addEventListener('click', submitLinkModal);
  app.linkPasteBtn.addEventListener('click', handleLinkPaste);
  for (const input of [app.linkUrlInput, app.linkLabelInput]) {
    input.addEventListener('input', () => setLinkError(''));
    input.addEventListener('keydown', (event) => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        submitLinkModal();
      }
    });
  }

  app.markdownClose.addEventListener('click', closeMarkdownModal);
  app.markdownCancel.addEventListener('click', closeMarkdownModal);
  app.markdownConfirm.addEventListener('click', submitMarkdownModal);
  app.markdownSourceInput.addEventListener('input', () => setMarkdownError(''));
  app.markdownToolbar.addEventListener('mousedown', (event) => {
    if (event.target.closest?.('[data-md-action]')) event.preventDefault();
  });
  app.markdownToolbar.addEventListener('click', onMarkdownToolbarClick);

  app.commentClose.addEventListener('click', closeCommentModal);
  app.commentCancel.addEventListener('click', closeCommentModal);
  app.commentConfirm.addEventListener('click', submitCommentModal);
  app.commentDelete.addEventListener('click', deleteCurrentComment);
  app.commentTextInput.addEventListener('input', () => setCommentError(''));

  app.todoClose.addEventListener('click', closeTodoModal);
  app.todoCancel.addEventListener('click', closeTodoModal);
  app.todoConfirm.addEventListener('click', submitTodoModal);
  app.todoTitleInput.addEventListener('input', () => setTodoError(''));
  app.todoItemsInput.addEventListener('input', () => setTodoError(''));

  app.undoBtn.addEventListener('click', () => undo());
  app.redoBtn.addEventListener('click', () => redo());

  app.zoomIn.addEventListener('click', () => zoomBy(1.25));
  app.zoomOut.addEventListener('click', () => zoomBy(0.8));
  app.zoomFit.addEventListener('click', fitFromButton);
  app.zoomLabel.addEventListener('click', resetZoom);

  app.inspectorToggle.addEventListener('click', () => toggleInspector());
  app.inspectorClose.addEventListener('click', () => toggleInspector(false));

  app.title.addEventListener('input', () => {
    state.title = app.title.value;
    document.title = state.title ? `${state.title} · ${APP_NAME}` : `${APP_NAME} · 在线白板`;
    updateActiveBoardTabTitle();
    scheduleSave();
  });
  app.title.addEventListener('change', () => {
    if (!state.title.trim()) {
      state.title = '未命名白板';
      app.title.value = state.title;
    }
    document.title = `${state.title} · ${APP_NAME}`;
    updateActiveBoardTabTitle();
    pushHistory();
    updateHistoryButtons();
  });
  app.title.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      app.title.blur();
    }
  });

  app.inspectorBody.addEventListener('click', onInspectorClick);
  app.inspectorBody.addEventListener('input', onInspectorInput);
  app.inspectorBody.addEventListener('change', onInspectorChange);
  app.inspector.addEventListener(
    'pointerdown',
    (event) => {
      if (!state.editing) return;
      const interactive = Boolean(event.target.closest && event.target.closest('button, input, select, textarea, label, [data-act]'));
      finishEditing(true, { keepInspector: interactive });
    },
    true
  );

  app.svg.addEventListener('pointerdown', onPointerDown);
  app.svg.addEventListener('click', onCanvasClick);
  app.svg.addEventListener('dblclick', onDoubleClick);
  app.svg.addEventListener('contextmenu', onCanvasContextMenu);
  app.svg.addEventListener('wheel', handleWheel, { passive: false });
  app.svg.addEventListener('auxclick', (event) => event.preventDefault());
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('resize', handleWindowResize);
  window.addEventListener('blur', () => {
    closeShapeContextMenu();
    closeCommentMenu();
    closeBoardLibraryMenu();
    closeCanvasCreateMenus();
    closeConnectorShapeMenu();
    if (spaceDown) {
      spaceDown = false;
      document.body.classList.remove('space-pan');
    }
    if (interaction) cancelInteraction();
  });
  window.addEventListener('pagehide', () => {
    if (state.editing) finishEditing(true);
    saveNow();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow();
  });

  document.addEventListener('pointerdown', handleCommentPopoverOutsidePointerDown, true);
  document.addEventListener('pointerdown', handleDocumentPointerDown);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  app.importInput.addEventListener('change', handleImportFile);

  app.contextMenu.addEventListener('click', onShapeContextMenuClick);
  app.contextMenu.addEventListener('contextmenu', (event) => event.preventDefault());
  app.canvasMenu.addEventListener('click', onCanvasContextMenuClick);
  app.canvasMenu.addEventListener('contextmenu', (event) => event.preventDefault());
  app.canvasShapePicker.addEventListener('click', onCanvasShapePickerClick);
  app.commentMenu.addEventListener('click', onCommentMenuClick);
  app.commentMenu.addEventListener('contextmenu', (event) => event.preventDefault());
  app.connectorMenuGrid.addEventListener('click', onConnectorShapeMenuClick);
  app.connectorMenuClose.addEventListener('click', closeConnectorShapeMenu);
  app.connectorMenuCustomize.addEventListener('click', openConnectorShapesModal);
  app.connectorMenu.addEventListener('contextmenu', (event) => event.preventDefault());
  app.connectorShapesList.addEventListener('click', onConnectorShapesListClick);
  app.connectorShapesReset.addEventListener('click', resetConnectorShapesSettings);
  app.connectorShapesSave.addEventListener('click', saveConnectorShapesSettings);
  app.connectorShapesCancel.addEventListener('click', closeConnectorShapesModal);
  app.connectorShapesClose.addEventListener('click', closeConnectorShapesModal);
  app.selectionQuickbar.addEventListener('click', onSelectionQuickbarClick);

  document.querySelector('.brand')?.addEventListener('click', (event) => {
    event.preventDefault();
    fitFromButton();
  });
}

/* ---------- Initialisation ---------- */

function init() {
  cacheDom();
  app.svg.setAttribute('font-family', FONT_FAMILY);
  app.svg.setAttribute('tabindex', '0');
  if (window.innerWidth <= 1100) {
    app.root.classList.add('inspector-collapsed');
    app.inspectorToggle.setAttribute('aria-expanded', 'false');
  } else {
    app.inspectorToggle.setAttribute('aria-expanded', 'true');
  }
  hydrateIcons();
  renderToolRail();
  renderInspector();
  wireEvents();

  initializeUserSession();

  requestAnimationFrame(() => {
    renderOverlay();
    updateBackground();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
