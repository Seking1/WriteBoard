'use strict';

/* ==========================================================================
   墨板 · 属性面板与控件
   ========================================================================== */

function controlAttrs(scope, prop, section = '') {
  return `data-scope="${escapeAttr(scope)}"${section ? ` data-section="${escapeAttr(section)}"` : ''} data-prop="${escapeAttr(prop)}"`;
}

function formatNumeric(value) {
  const rounded = Math.round(Number(value) * 100) / 100;
  return Number.isFinite(rounded) ? String(rounded) : '';
}

function shapePreviewSVG(shape) {
  const body = shapeGeometryMarkup(
    shape,
    1.8,
    2,
    34.4,
    20,
    'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"'
  );
  return `<svg viewBox="0 0 38 24" aria-hidden="true">${body}</svg>`;
}

function elementDisplayLabel(element) {
  if (element?.type === 'shape') {
    return COMMON_SHAPE_IDS.has(element.shape) ? '形状' : '流程图';
  }
  return ELEMENT_TYPE_LABELS[element?.type] || '属性';
}

function inspectorSection(title, content, mini = '') {
  return `<section class="panel-section"><div class="section-title"><span>${escapeHTML(title)}</span>${mini ? `<span class="mini">${escapeHTML(mini)}</span>` : ''}</div>${content}</section>`;
}

function tipCard(text, iconName = 'sparkles') {
  return `<div class="tip-card">${icon(iconName, 16)}<p>${text}</p></div>`;
}

function colorField({ label, prop, value, swatches = STROKE_SWATCHES, scope = 'element', section = '', allowNone = false, fallback = null }) {
  const isNone = value === 'none' || value === 'transparent';
  const fallbackColor = fallback || (swatches === FILL_SWATCHES ? '#ffffff' : '#1f2937');
  const inputValue = colorForInput(value, fallbackColor);
  const attrs = controlAttrs(scope, prop, section);
  const normalized = String(value || '').toLowerCase();
  return `<div class="field" data-field>
    <div class="field-head"><span>${escapeHTML(label)}</span>${allowNone ? `<button class="none-chip${isNone ? ' active' : ''}" type="button" data-act="set" ${attrs} data-value="none" data-value-type="string" title="设为透明">无</button>` : ''}</div>
    <div class="color-main">
      <input type="color" class="color-input" value="${inputValue}" data-role="prop" ${attrs} data-conversion="color" aria-label="${escapeAttr(label)}">
      <span class="color-value" data-role="value-label">${escapeHTML(isNone ? '无填充' : normalized.toUpperCase())}</span>
    </div>
    <div class="swatches">${swatches
      .map((color) => `<button class="swatch${!isNone && normalized === color ? ' active' : ''}" type="button" style="--c:${color}" data-act="set" ${attrs} data-value="${color}" data-value-type="string" title="${color}" aria-label="颜色 ${color}"></button>`)
      .join('')}</div>
  </div>`;
}

function rangeField({ label, prop, value, min, max, step = 1, scope = 'element', section = '', unit = '' }) {
  const attrs = controlAttrs(scope, prop, section);
  return `<div class="field" data-field>
    <div class="field-head"><span>${escapeHTML(label)}</span><output class="field-value" data-role="output" data-unit="${escapeAttr(unit)}">${formatNumeric(value)}${escapeHTML(unit)}</output></div>
    <input type="range" class="range" min="${min}" max="${max}" step="${step}" value="${formatNumeric(value)}" data-role="prop" ${attrs} data-conversion="number" aria-label="${escapeAttr(label)}">
  </div>`;
}

function numberField({ label, prop, value, min, max, step = 1, scope = 'element', section = '', unit = '' }) {
  const attrs = controlAttrs(scope, prop, section);
  return `<div class="field">
    <div class="field-head"><span>${escapeHTML(label)}</span><span class="field-value">${escapeHTML(unit)}</span></div>
    <input type="number" class="number-input" min="${min}" max="${max}" step="${step}" value="${formatNumeric(value)}" data-role="prop" ${attrs} data-conversion="number" aria-label="${escapeAttr(label)}">
  </div>`;
}

function segmentedField({ label, prop, value, options, scope = 'element', section = '' }) {
  const attrs = controlAttrs(scope, prop, section);
  return `<div class="field">
    ${label ? `<div class="field-head"><span>${escapeHTML(label)}</span></div>` : ''}
    <div class="seg">${options
      .map((option) => `<button type="button" class="${String(option.value) === String(value) ? 'active' : ''}" data-act="set" ${attrs} data-value="${escapeAttr(option.value)}" data-value-type="${option.type || 'string'}" title="${escapeAttr(option.title || option.label)}">${option.iconName ? icon(option.iconName, 14) : ''}<span>${escapeHTML(option.label)}</span></button>`)
      .join('')}</div>
  </div>`;
}

function setChip({ label, value, active, scope = 'element', section = '', prop, valueType = 'string', iconName = '', title = '', disabled = false }) {
  const attrs = controlAttrs(scope, prop, section);
  return `<button class="chip${active ? ' active' : ''}" type="button" data-act="set" ${attrs} data-value="${escapeAttr(value)}" data-value-type="${valueType}"${disabled ? ' disabled' : ''} title="${escapeAttr(title || label)}">${iconName ? icon(iconName, 14) : ''}<span>${escapeHTML(label)}</span></button>`;
}

function toggleChip({ label, active, scope = 'element', section = '', prop, iconName = '', title = '', disabled = false }) {
  return setChip({ label, value: active ? 'false' : 'true', active, scope, section, prop, valueType: 'bool', iconName, title, disabled });
}

function shapeGrid({ current, scope, section, prop = 'shape' }) {
  const attrs = controlAttrs(scope, prop, section);
  return SHAPE_GROUPS.map(
    (group) => `<div class="shape-group">
      <div class="shape-group-head"><span>${escapeHTML(group.title)}</span><span>${escapeHTML(group.hint)}</span></div>
      <div class="shape-grid">${group.items.map((shape) => `<button type="button" class="shape-opt${current === shape ? ' active' : ''}" data-act="set" ${attrs} data-value="${shape}" data-value-type="string" title="${escapeAttr(SHAPE_DEFS[shape].name)}"><span class="shape-preview">${shapePreviewSVG(shape)}</span><span>${escapeHTML(SHAPE_DEFS[shape].name)}</span></button>`).join('')}</div>
    </div>`
  ).join('');
}

function themeGrid({ current, scope, section, prop = 'theme' }) {
  const attrs = controlAttrs(scope, prop, section);
  return `<div class="theme-grid">${MIND_THEMES.map((theme, index) => `<button type="button" class="theme-opt${Number(current) === index ? ' active' : ''}" data-act="set" ${attrs} data-value="${index}" data-value-type="number" title="${escapeAttr(theme.name)}"><span class="theme-dot" style="--c:${theme.accent};--c2:${theme.c2}"></span><span>${escapeHTML(theme.name)}</span></button>`).join('')}</div>`;
}

function actionBtn({ act, label, iconName, wide = false, danger = false, disabled = false, groupId = '' }) {
  return `<button class="action-btn${wide ? ' wide' : ''}${danger ? ' danger' : ''}" type="button" data-act="${act}"${groupId ? ` data-group-id="${escapeAttr(groupId)}"` : ''}${disabled ? ' disabled' : ''}>${icon(iconName, 14)}<span>${escapeHTML(label)}</span></button>`;
}

function groupMemberActionBtn({ act, id, label, iconName }) {
  return `<button class="bound-group-action" type="button" data-act="${act}" data-id="${escapeAttr(id)}" title="${escapeAttr(label)}">${icon(iconName, 11)}<span>${escapeHTML(label)}</span></button>`;
}

function shortcutsBlock(rows) {
  return `<div class="shortcut-rows">${rows
    .map((row) => `<div class="shortcut-row"><span>${row.label}</span><span class="keys">${row.keys}</span></div>`)
    .join('')}</div>`;
}

/* ---------- Summaries ---------- */

function elementSummarySubtitle(element) {
  switch (element.type) {
    case 'shape': {
      const name = SHAPE_DEFS[element.shape]?.name || '形状';
      const preview = element.text ? element.text.split('\n')[0].slice(0, 14) : '双击输入文字';
      return `${name} · ${preview}`;
    }
    case 'text': {
      const preview = element.text ? element.text.replace(/\s+/g, ' ').slice(0, 18) : '双击输入文字';
      return `${Math.round(element.w)} × ${Math.round(element.h)} · ${preview}`;
    }
    case 'table':
      return `${element.rows} 行 × ${element.cols} 列 · 双击编辑单元格`;
    case 'ink':
      return `自由手绘 · ${element.points.length} 个笔点`;
    case 'line': {
      const attached = (element.startId ? 1 : 0) + (element.endId ? 1 : 0);
      return attached ? `已吸附 ${attached} 个端点 · 拖动圆点调整` : '自由连线 · 拖动圆点调整';
    }
    case 'filelink':
      return element.url;
    case 'markdown': {
      const firstLine = element.source.split('\n').find((line) => line.trim()) || '';
      const preview = firstLine
        .replace(/^#{1,6}\s*/u, '')
        .replace(/[*_~`>#]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 22);
      return `${Math.round(element.w)} × ${Math.round(element.h)} · ${preview || 'Markdown 卡片'}`;
    }
    case 'todo': {
      const items = Array.isArray(element.items) ? element.items : [];
      const done = items.filter((item) => item.done).length;
      return `${items.length} 条待办 · ${done} 条已完成 · 双击编辑`;
    }
    case 'mindmap': {
      const count = countMindNodes(element.tree);
      return `${count} 个主题 · Tab 子主题 · Enter 同级`;
    }
    default:
      return '';
  }
}

function summaryCard(elementOrCount, type = null) {
  if (typeof elementOrCount === 'number') {
    return `<div class="summary">
      <span class="summary-icon">${icon('layers', 19)}</span>
      <span class="summary-text"><strong>已选择 ${elementOrCount} 个对象</strong><span>样式修改会应用到受支持的对象</span></span>
    </div>`;
  }
  const element = elementOrCount;
  const label = elementDisplayLabel(element);
  return `<div class="summary">
    <span class="summary-icon">${icon(ELEMENT_TYPE_ICONS[element.type] || 'layers', 19)}</span>
    <span class="summary-text"><strong>${escapeHTML(label)}</strong><span>${escapeHTML(elementSummarySubtitle(element))}</span></span>
  </div>`;
}

function groupMemberPreview(element) {
  let text = '';
  switch (element.type) {
    case 'shape':
      text = element.text || SHAPE_DEFS[element.shape]?.name || '';
      break;
    case 'text':
      text = element.text;
      break;
    case 'markdown':
      text = (element.source.split('\n').find((line) => line.trim()) || '')
        .replace(/^#{1,6}\s*/u, '')
        .replace(/[*_~`>#]/g, '')
        .trim();
      break;
    case 'todo':
      text = element.title;
      break;
    case 'filelink':
      text = element.label || element.url;
      break;
    case 'mindmap':
      text = element.tree?.text || '';
      break;
    case 'table':
      text = `${element.rows} × ${element.cols}`;
      break;
    case 'line':
      text = '连线';
      break;
    case 'ink':
      text = '手绘';
      break;
    default:
      text = '';
  }
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

function boundGroupSection(groupId) {
  const members = boundGroupMembers(groupId);
  if (!members.length) return '';
  const lockedCount = members.filter((member) => member.locked).length;
  const allLocked = lockedCount === members.length;
  const noneLocked = lockedCount === 0;
  const items = members.map((member) => {
    const preview = groupMemberPreview(member);
    return `<li class="bound-group-member">
      <span class="bound-group-member-main"><strong>${escapeHTML(elementDisplayLabel(member))}</strong>${preview ? `<span>${escapeHTML(preview)}</span>` : ''}</span>
      <span class="bound-group-member-actions">
        ${groupMemberActionBtn({
          act: member.locked ? 'unlock-member' : 'lock-member',
          id: member.id,
          label: member.locked ? '解锁' : '锁定',
          iconName: member.locked ? 'unlock' : 'lock'
        })}
        ${groupMemberActionBtn({ act: 'unbind-member', id: member.id, label: '取消绑定', iconName: 'close' })}
      </span>
    </li>`;
  }).join('');
  return inspectorSection(
    '绑定元素组',
    `<p class="section-note">${lockedCount
      ? `${lockedCount} 个对象已锁定，移动时不会跟随。`
      : '拖动组内任意一个对象，整组会一起移动。'}</p>
     <ul class="bound-group-list">${items}</ul>
     <div class="actions-grid">
       ${actionBtn({ act: 'lock-group', label: '锁定整组', iconName: 'lock', groupId, disabled: allLocked })}
       ${actionBtn({ act: 'unlock-group', label: '解锁整组', iconName: 'unlock', groupId, disabled: noneLocked })}
       ${actionBtn({ act: 'unbind-group', label: '解绑整组', iconName: 'link', wide: true, groupId })}
     </div>`,
    `${members.length} 个对象`
  );
}

function lockedGroupSection() {
  const members = state.elements.filter((element) => element.locked);
  if (!members.length) return '';
  const items = members.map((member) => {
    const preview = groupMemberPreview(member);
    return `<li class="bound-group-member">
      <span class="bound-group-member-main"><strong>${escapeHTML(elementDisplayLabel(member))}</strong>${preview ? `<span>${escapeHTML(preview)}</span>` : ''}</span>
      <span class="bound-group-member-actions">
        ${groupMemberActionBtn({ act: 'unlock-member', id: member.id, label: '解锁', iconName: 'unlock' })}
      </span>
    </li>`;
  }).join('');
  return inspectorSection(
    '锁定组',
    `<p class="section-note">当前共有 ${members.length} 个锁定对象，移动时会保持原位。</p>
     <ul class="bound-group-list">${items}</ul>
     <div class="actions-grid">${actionBtn({ act: 'unlock-locked-group', label: '全部解锁', iconName: 'unlock', wide: true })}</div>`,
    `${members.length} 个对象`
  );
}

function multiGroupSection(selected) {
  const groupId = selectionCommonGroupId(selected);
  if (groupId) return boundGroupSection(groupId);
  const hasGroup = selected.some((element) => element.groupId);
  return inspectorSection(
    '绑定元素组',
    `<p class="section-note">${hasGroup ? '所选对象不在同一个绑定组。' : '所选对象尚未绑定。'}绑定后拖动其中一个对象，整组会一起移动。</p>
     <div class="actions-grid">${actionBtn({ act: 'bind-selection', label: '绑定所选对象', iconName: 'link', wide: true })}</div>`,
    `${selected.length} 个对象`
  );
}

function insertAfterSummary(html, extra) {
  if (!extra) return html;
  const index = html.indexOf('<section');
  if (index < 0) return `${html}${extra}`;
  return `${html.slice(0, index)}${extra}${html.slice(index)}`;
}

/* ---------- Canvas & tool settings ---------- */

function canvasSection() {
  return inspectorSection(
    '画布背景',
    `<div class="field">
       <div class="field-head"><span>背景样式</span></div>
       <div class="seg" role="group" aria-label="画布背景">
         ${[['dots', '点阵'], ['grid', '网格'], ['plain', '纯色']]
           .map(([value, label]) => `<button type="button" class="${state.background === value ? 'active' : ''}" data-act="set" data-scope="canvas" data-prop="background" data-value="${value}" data-value-type="string">${label}</button>`)
           .join('')}
       </div>
     </div>
     ${colorField({ label: '背景颜色', prop: 'backgroundColor', value: state.backgroundColor, swatches: CANVAS_BG_SWATCHES, scope: 'canvas', fallback: CANVAS_BG_DEFAULT })}
     <div class="field">
       <div class="field-head"><span>连线终点形状</span></div>
       <button type="button" class="btn connector-settings-btn" data-act="connector-shapes">自定义形状（${app.connectorShapeIds.length}）</button>
     </div>
     <p class="section-note">点阵和网格会叠加在背景颜色上；画布内容会自动保存在当前浏览器里，刷新页面不会丢失。</p>`
  );
}

function toolSettingsSection() {
  const tool = state.tool;
  const settings = state.toolSettings;
  let content = '';

  if (tool === 'pen') {
    content = inspectorSection(
      '画笔设置',
      `${colorField({ label: '颜色', prop: 'stroke', value: settings.pen.stroke, scope: 'tool', section: 'pen' })}
       ${rangeField({ label: '粗细', prop: 'strokeWidth', value: settings.pen.strokeWidth, min: 1, max: 14, step: 1, scope: 'tool', section: 'pen', unit: ' px' })}`,
      '自由手绘'
    );
    return content + tipCard('在画布上按住鼠标自由绘制，松开就完成一笔；可以连续画多笔。');
  }

  if (tool === 'shape') {
    content = inspectorSection(
      '选择图形',
      shapeGrid({ current: settings.shape.shape, scope: 'tool', section: 'shape' }),
      '再次点击工具可展开'
    );
    content += inspectorSection(
      '默认样式',
      `${colorField({ label: '线条颜色', prop: 'stroke', value: settings.shape.stroke, scope: 'tool', section: 'shape' })}
       ${rangeField({ label: '线条粗细', prop: 'strokeWidth', value: settings.shape.strokeWidth, min: 1, max: 10, step: 1, scope: 'tool', section: 'shape', unit: ' px' })}
       ${numberField({ label: '文字大小', prop: 'fontSize', value: settings.shape.fontSize, min: 10, max: 48, step: 1, scope: 'tool', section: 'shape', unit: ' px' })}`
    );
    return content + tipCard('在画布上拖出形状，点击可以直接使用默认尺寸。创建后可以继续调整样式和文字。');
  }

  if (tool === 'line') {
    content = inspectorSection(
      '连线设置',
      `${segmentedField({ label: '线条类型', prop: 'routing', value: settings.line.routing, scope: 'tool', section: 'line', options: [
        { value: 'straight', label: '直线' },
        { value: 'elbow', label: '折线' },
        { value: 'curve', label: '曲线' }
      ] })}
       <div class="field"><div class="field-head"><span>端点</span></div><div class="chips">
         ${toggleChip({ label: '起点箭头', active: settings.line.startArrow, scope: 'tool', section: 'line', prop: 'startArrow', iconName: 'arrowRight' })}
         ${toggleChip({ label: '终点箭头', active: settings.line.endArrow, scope: 'tool', section: 'line', prop: 'endArrow', iconName: 'arrowRight' })}
         ${toggleChip({ label: '虚线', active: settings.line.dashed, scope: 'tool', section: 'line', prop: 'dashed', iconName: 'line' })}
       </div></div>
       ${colorField({ label: '线条颜色', prop: 'stroke', value: settings.line.stroke, scope: 'tool', section: 'line' })}
       ${rangeField({ label: '线条粗细', prop: 'strokeWidth', value: settings.line.strokeWidth, min: 1, max: 10, step: 1, scope: 'tool', section: 'line', unit: ' px' })}`,
      '拖动绘制'
    );
    return content + tipCard('从起点拖到终点画线；把端点拖到对象上会自动吸附，之后移动对象连线会跟随。');
  }

  if (tool === 'text') {
    content = inspectorSection(
      '文本设置',
      `${colorField({ label: '文字颜色', prop: 'textColor', value: settings.text.textColor, swatches: TEXT_SWATCHES, scope: 'tool', section: 'text' })}
       ${numberField({ label: '字号', prop: 'fontSize', value: settings.text.fontSize, min: 10, max: 72, step: 1, scope: 'tool', section: 'text', unit: ' px' })}
       ${segmentedField({ label: '对齐', prop: 'textAlign', value: settings.text.textAlign, scope: 'tool', section: 'text', options: [
        { value: 'left', label: '左对齐', iconName: 'alignLeft' },
        { value: 'center', label: '居中', iconName: 'alignCenter' },
        { value: 'right', label: '右对齐', iconName: 'alignRight' }
      ] })}
       <div class="field"><div class="field-head"><span>字重与倾斜</span></div><div class="chips">
         ${toggleChip({ label: '加粗', active: Number(settings.text.fontWeight) >= 600, scope: 'tool', section: 'text', prop: 'fontWeight', iconName: 'bold' })}
         ${toggleChip({ label: '斜体', active: settings.text.fontStyle === 'italic', scope: 'tool', section: 'text', prop: 'fontStyle', iconName: 'italic' })}
       </div></div>`,
      '点击输入'
    );
    return content + tipCard('在画布上点击一下就可以直接打字，按 <kbd>Ctrl</kbd> + <kbd>Enter</kbd> 完成输入。');
  }

  if (tool === 'todo') {
    return tipCard('点击画布添加一份待办清单；保存后会自动切回选择工具，可以直接在卡片上勾选，或双击卡片修改标题和清单。', 'todo');
  }

  if (tool === 'table') {
    content = inspectorSection(
      '表格设置',
      `<div class="field"><div class="field-head"><span>新表格</span></div><div class="chips">
         ${toggleChip({ label: '首行为表头', active: settings.table.header, scope: 'tool', section: 'table', prop: 'header', iconName: 'table' })}
       </div></div>
       ${colorField({ label: '边框颜色', prop: 'stroke', value: settings.table.stroke, scope: 'tool', section: 'table' })}
       ${numberField({ label: '字号', prop: 'fontSize', value: settings.table.fontSize, min: 10, max: 40, step: 1, scope: 'tool', section: 'table', unit: ' px' })}`,
      '3 × 3 起步'
    );
    return content + tipCard('拖出一个表格，双击单元格开始输入。在单元格里按 <kbd>Tab</kbd> 会跳到下一格，并自动补行。');
  }

  if (tool === 'mindmap') {
    content = inspectorSection(
      '导图设置',
      `${themeGrid({ current: settings.mindmap.theme, scope: 'tool', section: 'mindmap' })}
       ${numberField({ label: '文字大小', prop: 'fontSize', value: settings.mindmap.fontSize, min: 12, max: 32, step: 1, scope: 'tool', section: 'mindmap', unit: ' px' })}`,
      '自动布局'
    );
    return content + tipCard('点击空白处新建导图；选中主题后按 <kbd>Tab</kbd> 添加子主题，按 <kbd>Enter</kbd> 添加同级主题。');
  }

  if (tool === 'comment') {
    return tipCard('点击对象或空白处添加批注，也可以在任意对象上右键选择「添加批注」；思维导图的批注会贴到具体主题节点。同一对象或节点的批注合并为右上角的数量圆圈，点击展开或收起；展开后点击条目编辑，右键圆圈可删除整组、右键条目可删除单条。批注圆圈可被连线工具吸附。按 <kbd>Esc</kbd> 退出批注工具。', 'comment');
  }

  if (tool === 'eraser') {
    return tipCard('点击一个对象，或按住鼠标划过多个对象，就能把它们擦掉。手绘笔触也可以整笔擦除。', 'eraser');
  }

  if (tool === 'hand') {
    return tipCard('按住鼠标拖动来平移画布；松开 <kbd>空格</kbd> 并使用选择工具也可以随时随地平移。', 'hand');
  }

  if (tool === 'select') {
    return inspectorSection(
      '快速上手',
      shortcutsBlock([
        { label: '选择 / 移动', keys: '<kbd>V</kbd>' },
        { label: '多选对象', keys: '<kbd>Shift</kbd> + 点击' },
        { label: '编辑文字 / 清单', keys: '双击对象' },
        { label: '平移画布', keys: '<kbd>空格</kbd> + 拖动' },
        { label: '缩放画布', keys: '<kbd>Ctrl</kbd> + 滚轮' },
        { label: '撤销上一步', keys: '<kbd>Ctrl</kbd> + <kbd>Z</kbd>' }
      ]),
      '开始创作'
    );
  }

  return '';
}

function commentsListSection() {
  const comments = Array.isArray(state.comments) ? state.comments : [];
  if (!comments.length) return '';
  const items = comments
    .map((comment, index) => {
      const text = String(comment.text || '').replace(/\s+/g, ' ').trim();
      return `<div class="comment-item">
        <button type="button" class="comment-item-main" data-act="comment-edit" data-comment-id="${escapeAttr(comment.id)}" title="${escapeAttr(text)}">
          <span class="comment-item-index">${index + 1}</span>
          <span class="comment-item-body"><span class="comment-item-text">${escapeHTML(text)}</span><span class="comment-item-meta">${escapeHTML(commentTargetLabel(comment.targetId, comment.targetNodeId))}</span></span>
        </button>
        <button type="button" class="comment-item-delete" data-act="comment-delete" data-comment-id="${escapeAttr(comment.id)}" title="删除批注" aria-label="删除批注">${icon('trash', 14)}</button>
      </div>`;
    })
    .join('');
  return inspectorSection('批注', `<div class="comment-list">${items}</div>`, `${comments.length} 条`);
}

function blankInspector() {
  let html = toolSettingsSection();
  html += commentsListSection();
  html += canvasSection();
  if (state.tool === 'select') {
    html += tipCard('右上角可以导出 PNG、SVG 或 JSON；也可以在「文件」菜单里导入之前保存的 JSON 继续编辑。', 'download');
  }
  return html;
}

/* ---------- Single element inspector ---------- */

function commonActions(element) {
  const isMind = element.type === 'mindmap';
  return inspectorSection(
    '操作',
    `<div class="actions-grid">
      ${actionBtn({ act: 'duplicate', label: '创建副本', iconName: 'copy' })}
      ${actionBtn({ act: element.locked ? 'unlock-selection' : 'lock-selection', label: element.locked ? '解锁对象' : '锁定对象', iconName: element.locked ? 'unlock' : 'lock' })}
      ${actionBtn({ act: 'bring-front', label: '置于顶层', iconName: 'front' })}
      ${actionBtn({ act: 'send-back', label: '置于底层', iconName: 'back' })}
      ${actionBtn({ act: isMind ? 'delete-element' : 'delete-selection', label: isMind ? '删除导图' : '删除对象', iconName: 'trash', danger: true })}
    </div>`
  );
}

function shapeInspector(element) {
  let html = summaryCard(element);
  html += inspectorSection(
    '外观',
    `${colorField({ label: '填充', prop: 'style.fill', value: element.style.fill, swatches: FILL_SWATCHES, allowNone: true })}
     ${colorField({ label: '线条', prop: 'style.stroke', value: element.style.stroke })}
     ${rangeField({ label: '线条粗细', prop: 'style.strokeWidth', value: element.style.strokeWidth, min: 1, max: 12, step: 1, unit: ' px' })}`
  );
  html += inspectorSection(
    '文字',
    `${numberField({ label: '字号', prop: 'style.fontSize', value: element.style.fontSize, min: 10, max: 60, step: 1, unit: ' px' })}
     ${colorField({ label: '文字颜色', prop: 'style.textColor', value: element.style.textColor, swatches: TEXT_SWATCHES })}`,
    '双击编辑'
  );
  html += commonActions(element);
  return html;
}

function textInspector(element) {
  let html = summaryCard(element);
  html += inspectorSection(
    '排版',
    `${colorField({ label: '文字颜色', prop: 'style.textColor', value: element.style.textColor, swatches: TEXT_SWATCHES })}
     ${numberField({ label: '字号', prop: 'style.fontSize', value: element.style.fontSize, min: 10, max: 96, step: 1, unit: ' px' })}
     ${segmentedField({ label: '对齐', prop: 'style.textAlign', value: element.style.textAlign, options: [
       { value: 'left', label: '左对齐', iconName: 'alignLeft' },
       { value: 'center', label: '居中', iconName: 'alignCenter' },
       { value: 'right', label: '右对齐', iconName: 'alignRight' }
     ] })}
     <div class="field"><div class="field-head"><span>字重与倾斜</span></div><div class="chips">
       ${setChip({ label: '加粗', value: Number(element.style.fontWeight) >= 600 ? '400' : '700', active: Number(element.style.fontWeight) >= 600, prop: 'style.fontWeight', valueType: 'number', iconName: 'bold' })}
       ${toggleChip({ label: '斜体', active: element.style.fontStyle === 'italic', prop: 'style.fontStyle', iconName: 'italic' })}
     </div></div>`,
    '双击编辑'
  );
  html += commonActions(element);
  return html;
}

function inkInspector(element) {
  let html = summaryCard(element);
  html += inspectorSection(
    '笔触',
    `${colorField({ label: '笔触颜色', prop: 'style.stroke', value: element.style.stroke })}
     ${rangeField({ label: '笔触粗细', prop: 'style.strokeWidth', value: element.style.strokeWidth, min: 1, max: 20, step: 1, unit: ' px' })}`
  );
  html += commonActions(element);
  return html;
}

function lineInspector(element) {
  let html = summaryCard(element);
  html += inspectorSection(
    '线条',
    `${segmentedField({ label: '线条类型', prop: 'style.routing', value: element.style.routing, options: [
       { value: 'straight', label: '直线' },
       { value: 'elbow', label: '折线' },
       { value: 'curve', label: '曲线' }
     ] })}
     <div class="field"><div class="field-head"><span>端点样式</span></div><div class="chips">
       ${toggleChip({ label: '起点箭头', active: element.style.startArrow, prop: 'style.startArrow', iconName: 'arrowRight' })}
       ${toggleChip({ label: '终点箭头', active: element.style.endArrow, prop: 'style.endArrow', iconName: 'arrowRight' })}
       ${toggleChip({ label: '虚线', active: element.style.dashed, prop: 'style.dashed', iconName: 'line' })}
     </div></div>
     ${colorField({ label: '线条颜色', prop: 'style.stroke', value: element.style.stroke })}
     ${rangeField({ label: '线条粗细', prop: 'style.strokeWidth', value: element.style.strokeWidth, min: 1, max: 12, step: 1, unit: ' px' })}`,
    '端点可拖动'
  );
  html += tipCard('选中连线后，拖动两端的白色圆点可以重新连接；拖到对象或思维导图主题节点上会自动吸附。', 'circleInfo');
  html += commonActions(element);
  return html;
}

function tableInspector(element) {
  let html = summaryCard(element);
  const canRemoveRow = element.rows > 1;
  const canRemoveCol = element.cols > 1;
  html += inspectorSection(
    '表格结构',
    `<div class="field"><div class="field-head"><span>表头</span></div><div class="chips">
       ${toggleChip({ label: '首行为表头', active: element.style.header, prop: 'style.header', iconName: 'table' })}
     </div></div>
     <div class="field"><div class="field-head"><span>行列</span><span class="field-value">${element.rows} × ${element.cols}</span></div>
       <div class="actions-grid">
         ${actionBtn({ act: 'table-add-row', label: '添加行', iconName: 'plus' })}
         ${actionBtn({ act: 'table-add-col', label: '添加列', iconName: 'plus' })}
         ${actionBtn({ act: 'table-remove-row', label: '删除末行', iconName: 'minus', disabled: !canRemoveRow })}
         ${actionBtn({ act: 'table-remove-col', label: '删除末列', iconName: 'minus', disabled: !canRemoveCol })}
       </div>
     </div>
     <p class="section-note">双击单元格编辑；按 <kbd>Tab</kbd> 跳到下一格，最后一格会自动补行。</p>`,
    '自动扩展'
  );
  html += inspectorSection(
    '样式',
    `${colorField({ label: '背景', prop: 'style.fill', value: element.style.fill, swatches: FILL_SWATCHES, allowNone: true })}
     ${colorField({ label: '表头背景', prop: 'style.headerFill', value: element.style.headerFill, swatches: FILL_SWATCHES, allowNone: true })}
     ${colorField({ label: '边框颜色', prop: 'style.stroke', value: element.style.stroke })}
     ${rangeField({ label: '边框粗细', prop: 'style.strokeWidth', value: element.style.strokeWidth, min: 1, max: 8, step: 0.5, unit: ' px' })}
     ${numberField({ label: '字号', prop: 'style.fontSize', value: element.style.fontSize, min: 10, max: 48, step: 1, unit: ' px' })}
     ${colorField({ label: '文字颜色', prop: 'style.textColor', value: element.style.textColor, swatches: TEXT_SWATCHES })}`
  );
  html += commonActions(element);
  return html;
}

function filelinkInspector(element) {
  let html = summaryCard(element);
  html += inspectorSection(
    '文件链接',
    `<div class="link-info"><strong>${escapeHTML(element.label)}</strong><code class="link-url">${escapeHTML(element.url)}</code></div>
     <div class="actions-grid">
       ${actionBtn({ act: 'file-open', label: '打开链接', iconName: 'externalLink' })}
       ${actionBtn({ act: 'file-copy', label: '复制路径', iconName: 'copy' })}
       ${actionBtn({ act: 'file-edit', label: '编辑链接', iconName: 'pen', wide: true })}
     </div>
     <p class="section-note">双击卡片也可以打开链接。通过 http:// 预览服务访问时，浏览器可能拦截本地文件跳转，此时会复制路径并提示。</p>`,
    '双击打开'
  );
  html += commonActions(element);
  return html;
}

function markdownInspector(element) {
  let html = summaryCard(element);
  html += inspectorSection(
    'Markdown 源码',
    `<pre class="md-source-preview">${escapeHTML(element.source)}</pre>
     <div class="actions-grid">
       ${actionBtn({ act: 'markdown-edit', label: '编辑内容', iconName: 'pen' })}
       ${actionBtn({ act: 'markdown-copy', label: '复制源码', iconName: 'copy' })}
     </div>
     <p class="section-note">双击卡片也可以编辑源码。支持标题、粗体、斜体、下划线、删除线、列表、任务列表、引用、代码块、表格、分隔线和链接文本；图片显示为占位文本。</p>`,
    '双击编辑'
  );
  html += commonActions(element);
  return html;
}

function todoInspector(element) {
  let html = summaryCard(element);
  const items = Array.isArray(element.items) ? element.items : [];
  const done = items.filter((item) => item.done).length;
  html += inspectorSection(
    '待办清单',
    `<div class="todo-info"><strong>${escapeHTML(element.title || '待办清单')}</strong><span>${done} / ${items.length} 已完成</span></div>
     <div class="actions-grid">
       ${actionBtn({ act: 'todo-edit', label: '编辑待办', iconName: 'todo', wide: true })}
     </div>
     <p class="section-note">点击卡片上的复选框切换完成状态；双击卡片也可以编辑标题和清单。在待办内容里用 <code>[x]</code> 可以标记已完成。</p>`,
    '可勾选'
  );
  html += commonActions(element);
  return html;
}

function mindmapInspector(element) {
  const found = state.activeMind && state.activeMind.mapId === element.id
    ? findMindNode(element.tree, state.activeMind.nodeId)
    : null;
  const activeLabel = found ? (found.depth === 0 ? '中心主题' : `主题「${found.node.text || '未命名'}」`) : '未选中主题';
  const canDeleteNode = Boolean(found && found.depth > 0);
  let html = summaryCard(element);
  html += inspectorSection(
    '导图',
    `${themeGrid({ current: element.theme, prop: 'theme' })}
     ${numberField({ label: '文字大小', prop: 'fontSize', value: element.fontSize, min: 12, max: 32, step: 1, unit: ' px' })}
     <p class="section-note">当前：<strong>${escapeHTML(activeLabel)}</strong>。${
       found ? '' : '点击导图里的一个主题，可以用下面按钮继续扩展。'
     }</p>`,
    '自动布局'
  );
  html += inspectorSection(
    '主题操作',
    `<div class="actions-grid">
       ${actionBtn({ act: 'mind-add-child', label: '添加子主题', iconName: 'plus' })}
       ${actionBtn({ act: 'mind-add-sibling', label: '添加同级主题', iconName: 'plus' })}
       ${actionBtn({ act: 'mind-delete-node', label: '删除当前主题', iconName: 'trash', wide: true, danger: true, disabled: !canDeleteNode })}
     </div>
     <p class="section-note">选中导图时按 <kbd>Tab</kbd> 添加子主题，按 <kbd>Enter</kbd> 添加同级主题；双击主题可修改文字。</p>`
  );
  html += commonActions(element);
  return html;
}

function singleInspector(element) {
  switch (element.type) {
    case 'shape':
      return shapeInspector(element);
    case 'text':
      return textInspector(element);
    case 'ink':
      return inkInspector(element);
    case 'line':
      return lineInspector(element);
    case 'table':
      return tableInspector(element);
    case 'filelink':
      return filelinkInspector(element);
    case 'markdown':
      return markdownInspector(element);
    case 'todo':
      return todoInspector(element);
    case 'mindmap':
      return mindmapInspector(element);
    default:
      return summaryCard(element);
  }
}

/* ---------- Multi-selection inspector ---------- */

function multiInspector(selected) {
  const findFirst = (types) => selected.find((element) => types.includes(element.type));
  let html = summaryCard(selected.length);

  const strokeElement = findFirst(['shape', 'line', 'ink', 'table']);
  const fillElement = findFirst(['shape', 'table']);
  const widthElement = strokeElement;
  const fontElement = findFirst(['shape', 'text', 'table']);
  const textColorElement = fillElement || findFirst(['text', 'table', 'shape']);

  let fields = '';
  if (strokeElement) {
    fields += colorField({ label: '线条 / 笔触', prop: 'style.stroke', value: strokeElement.style.stroke });
  }
  if (fillElement) {
    fields += colorField({ label: '填充 / 背景', prop: 'style.fill', value: fillElement.style.fill, swatches: FILL_SWATCHES, allowNone: true });
  }
  if (widthElement) {
    fields += rangeField({ label: '线条 / 笔触粗细', prop: 'style.strokeWidth', value: widthElement.style.strokeWidth, min: 1, max: 12, step: 1, unit: ' px' });
  }
  if (fontElement) {
    fields += numberField({ label: '文字大小', prop: 'style.fontSize', value: fontElement.style.fontSize, min: 10, max: 60, step: 1, unit: ' px' });
  }
  if (textColorElement) {
    const color = textColorElement.style.textColor || '#1f2937';
    fields += colorField({ label: '文字颜色', prop: 'style.textColor', value: color, swatches: TEXT_SWATCHES });
  }

  html += inspectorSection('统一样式', fields || '<p class="section-note">所选对象没有可统一调整的样式。</p>', `${selected.length} 个对象`);
  html += inspectorSection(
    '操作',
    `<div class="actions-grid">
      ${actionBtn({ act: 'duplicate', label: '创建副本', iconName: 'copy' })}
      ${actionBtn({ act: selected.every((element) => element.locked) ? 'unlock-selection' : 'lock-selection', label: selected.every((element) => element.locked) ? '解锁所选' : '锁定所选', iconName: selected.every((element) => element.locked) ? 'unlock' : 'lock' })}
      ${actionBtn({ act: 'bring-front', label: '置于顶层', iconName: 'front' })}
      ${actionBtn({ act: 'send-back', label: '置于底层', iconName: 'back' })}
      ${actionBtn({ act: 'delete-selection', label: '删除所选', iconName: 'trash', danger: true })}
    </div>`
  );
  return html;
}

/* ---------- Inspector root ---------- */

function renderInspector() {
  if (!app.inspectorBody) return;
  const selected = getSelectedElements();
  let title = '画布';
  let html = '';

  if (selected.length === 1) {
    title = elementDisplayLabel(selected[0]);
    html = singleInspector(selected[0]);
    let groupSections = '';
    if (selected[0].groupId) groupSections += boundGroupSection(selected[0].groupId);
    if (selected[0].locked) groupSections += lockedGroupSection();
    if (groupSections) html = insertAfterSummary(html, groupSections);
  } else if (selected.length > 1) {
    title = '批量编辑';
    html = multiInspector(selected);
    let groupSections = multiGroupSection(selected);
    if (selected.some((element) => element.locked)) groupSections += lockedGroupSection();
    html = insertAfterSummary(html, groupSections);
  } else {
    html = blankInspector();
    if (state.tool === 'comment') title = '批注';
    else if (state.tool === 'todo') title = '待办';
  }

  const signature = `${state.selectedIds.join(',')}|${state.activeMind ? state.activeMind.nodeId : ''}|${state.tool}`;
  const resetScroll = app.inspectorSignature !== signature;
  const previousScroll = app.inspectorBody.scrollTop;
  app.inspectorBody.innerHTML = html;
  app.inspectorBody.scrollTop = resetScroll ? 0 : previousScroll;
  app.inspectorSignature = signature;
  if (app.inspectorTitle) app.inspectorTitle.textContent = title;
}

/* ---------- Inspector events ---------- */

function parseControlValue(control) {
  const raw = control.dataset.value;
  const type = control.dataset.valueType || 'string';
  if (type === 'bool') return raw === 'true';
  if (type === 'number') return Number(raw);
  return raw;
}

function updateFieldReadout(control) {
  const field = control.closest('.field');
  if (!field) return;
  if (control.type === 'range') {
    const output = field.querySelector('[data-role="output"]');
    if (output) output.textContent = `${formatNumeric(control.value)}${output.dataset.unit || ''}`;
  } else if (control.type === 'color') {
    const label = field.querySelector('[data-role="value-label"]');
    if (label) label.textContent = String(control.value).toUpperCase();
    field.querySelectorAll('.swatch').forEach((swatch) => {
      swatch.classList.toggle('active', swatch.dataset.value === control.value.toLowerCase());
    });
    field.querySelectorAll('.none-chip').forEach((chip) => chip.classList.remove('active'));
  }
}

function applyInspectorScope(control, value, commit) {
  const scope = control.dataset.scope;
  if (scope === 'element') {
    setElementProp(control.dataset.prop, value, { commit, refresh: Boolean(commit) });
  } else if (scope === 'tool') {
    setToolSetting(control.dataset.section, control.dataset.prop, value, { refresh: Boolean(commit) });
  } else if (scope === 'canvas') {
    setCanvasSetting(control.dataset.prop, value, commit);
  }
}

function onInspectorInput(event) {
  const control = event.target.closest?.('[data-role="prop"]');
  if (!control || !app.inspectorBody.contains(control)) return;
  if (state.editing) finishEditing(true, { keepInspector: true });
  const value = control.dataset.conversion === 'number' ? Number(control.value) : control.value;
  if (!Number.isFinite(value) && control.dataset.conversion === 'number') return;
  applyInspectorScope(control, value, false);
  updateFieldReadout(control);
}

function onInspectorChange(event) {
  const control = event.target.closest?.('[data-role="prop"]');
  if (!control || !app.inspectorBody.contains(control)) return;
  if (state.editing) finishEditing(true, { keepInspector: true });
  const value = control.dataset.conversion === 'number' ? Number(control.value) : control.value;
  if (!Number.isFinite(value) && control.dataset.conversion === 'number') return;
  applyInspectorScope(control, value, true);
  updateFieldReadout(control);
}

function onInspectorClick(event) {
  const trigger = event.target.closest?.('[data-act]');
  if (!trigger || !app.inspectorBody.contains(trigger)) return;
  if (state.editing) finishEditing(true, { keepInspector: true });
  if (trigger.disabled) return;

  const act = trigger.dataset.act;
  if (act === 'set') {
    applyInspectorScope(trigger, parseControlValue(trigger), true);
    renderInspector();
    return;
  }

  switch (act) {
    case 'duplicate':
      duplicateSelection();
      break;
    case 'lock-selection':
      setSelectionLocked(true);
      break;
    case 'unlock-selection':
      setSelectionLocked(false);
      break;
    case 'lock-member':
      setElementLocked(trigger.dataset.id, true);
      break;
    case 'unlock-member':
      setElementLocked(trigger.dataset.id, false);
      break;
    case 'unbind-member':
      unbindGroupMember(trigger.dataset.id);
      break;
    case 'lock-group':
      setGroupLocked(trigger.dataset.groupId, true);
      break;
    case 'unlock-group':
      setGroupLocked(trigger.dataset.groupId, false);
      break;
    case 'unbind-group':
      ungroupSelectedGroup(trigger.dataset.groupId);
      break;
    case 'unlock-locked-group':
      unlockAllLockedElements();
      break;
    case 'bind-selection':
      bindSelectedElements();
      break;
    case 'ungroup-selection':
      ungroupSelectedGroup();
      break;
    case 'bring-front':
      bringToFront();
      break;
    case 'send-back':
      sendToBack();
      break;
    case 'delete-selection':
      deleteSelection();
      break;
    case 'delete-element':
      deleteSelection({ wholeMap: true });
      break;
    case 'table-add-row':
      mutateSelectedTable('add-row');
      break;
    case 'table-add-col':
      mutateSelectedTable('add-col');
      break;
    case 'table-remove-row':
      mutateSelectedTable('remove-row');
      break;
    case 'table-remove-col':
      mutateSelectedTable('remove-col');
      break;
    case 'mind-add-child':
      mindInspectorAction('child');
      break;
    case 'mind-add-sibling':
      mindInspectorAction('sibling');
      break;
    case 'mind-delete-node':
      mindInspectorAction('delete');
      break;
    case 'file-open':
      openSelectedFileLink();
      break;
    case 'file-copy':
      copySelectedFileLink();
      break;
    case 'file-edit':
      editSelectedFileLink();
      break;
    case 'markdown-edit':
      editSelectedMarkdown();
      break;
    case 'connector-shapes':
      openConnectorShapesModal();
      break;
    case 'markdown-copy':
      copySelectedMarkdown();
      break;
    case 'todo-edit':
      editSelectedTodo();
      break;
    case 'comment-edit':
      openCommentModal({ mode: 'edit', commentId: trigger.dataset.commentId });
      break;
    case 'comment-delete':
      removeComment(trigger.dataset.commentId);
      break;
    default:
      break;
  }
}
