'use strict';

/* ==========================================================================
   墨板 · 渲染：SVG 内容、选中层、视口与背景
   ========================================================================== */

const HANDLE_CURSORS = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize'
};

const ALL_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function fmt(value) {
  return Number(Number(value).toFixed(2));
}

function inkPath(points) {
  if (!points || !points.length) return '';
  if (points.length === 1) {
    return `M ${fmt(points[0][0])} ${fmt(points[0][1])} l 0.01 0`;
  }
  let d = `M ${fmt(points[0][0])} ${fmt(points[0][1])}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    d += ` Q ${fmt(current[0])} ${fmt(current[1])} ${fmt((current[0] + next[0]) / 2)} ${fmt((current[1] + next[1]) / 2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${fmt(last[0])} ${fmt(last[1])}`;
  return d;
}

function renderLabelText({ lines, x, y, width, boxHeight, fontSize, weight, color, lineHeightFactor = 1.35 }) {
  const lineHeight = fontSize * lineHeightFactor;
  const totalHeight = lines.length * lineHeight;
  const firstY = y + (boxHeight - totalHeight) / 2 + lineHeight / 2;
  return `<text x="${fmt(x)}" y="${fmt(firstY)}" font-size="${fontSize}" font-weight="${weight}" fill="${escapeAttr(color)}" text-anchor="middle" dominant-baseline="central" pointer-events="none">${lines
    .map((line, index) => `<tspan x="${fmt(x)}" y="${fmt(firstY + index * lineHeight)}">${escapeHTML(line)}</tspan>`)
    .join('')}</text>`;
}

function renderShape(element) {
  const editingLabel = state.editing && state.editing.elementId === element.id;
  const attrs = `fill="${escapeAttr(element.style.fill)}" stroke="${escapeAttr(element.style.stroke)}" stroke-width="${element.style.strokeWidth}" stroke-linejoin="round"`;
  const body = shapeGeometryMarkup(element.shape, element.x, element.y, element.w, element.h, attrs);
  let label = '';

  if (!editingLabel && element.text && element.text.trim()) {
    const box = shapeLabelBox(element.shape, element.x, element.y, element.w, element.h);
    const fontSize = element.style.fontSize;
    const lineHeight = fontSize * 1.35;
    const maxLines = Math.max(1, Math.floor(box.h / lineHeight));
    const lines = fitTextLines(element.text, box.w, fontSize, 500, false, maxLines, 1.35);
    if (lines.some((line) => line !== '')) {
      label = renderLabelText({
        lines,
        x: box.x + box.w / 2,
        y: box.y,
        boxHeight: box.h,
        fontSize,
        weight: 500,
        color: element.style.textColor,
        lineHeightFactor: 1.35
      });
    }
  }

  return `<g class="el el-shape" data-id="${escapeAttr(element.id)}" data-type="shape">${body}${label}</g>`;
}

function renderText(element) {
  if (state.editing && state.editing.elementId === element.id) return '';
  const lines = syncTextElement(element);
  const lineHeight = element.style.fontSize * (element.style.lineHeight || 1.5);
  const align = element.style.textAlign || 'left';
  const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
  const textX = align === 'center' ? element.x + element.w / 2 : align === 'right' ? element.x + element.w : element.x;
  const firstY = element.y + 2 + lineHeight / 2;
  const text = `<text x="${fmt(textX)}" y="${fmt(firstY)}" font-size="${element.style.fontSize}" font-weight="${element.style.fontWeight}" font-style="${element.style.fontStyle}" fill="${escapeAttr(element.style.textColor)}" text-anchor="${anchor}" dominant-baseline="central">${lines
    .map((line, index) => `<tspan x="${fmt(textX)}" y="${fmt(firstY + index * lineHeight)}">${escapeHTML(line)}</tspan>`)
    .join('')}</text>`;
  const frame = `<rect class="text-outer-frame" x="${fmt(element.x - TEXT_FRAME_PAD)}" y="${fmt(element.y - TEXT_FRAME_PAD)}" width="${fmt(element.w + TEXT_FRAME_PAD * 2)}" height="${fmt(element.h + TEXT_FRAME_PAD * 2)}" rx="${TEXT_FRAME_RADIUS}" fill="none" stroke="#8b95a7" stroke-width="1" stroke-opacity=".36" stroke-dasharray="3 4" stroke-linecap="round" pointer-events="none"/>`;
  return `<g class="el el-text" data-id="${escapeAttr(element.id)}" data-type="text">${frame}<rect x="${fmt(element.x)}" y="${fmt(element.y)}" width="${fmt(element.w)}" height="${fmt(element.h)}" fill="none" pointer-events="all"/>${text}</g>`;
}

function renderTable(element) {
  const { x, y, w, h, rows, cols, cells, style } = element;
  const cellW = w / cols;
  const cellH = h / rows;
  const editing = state.editing && state.editing.elementId === element.id ? state.editing : null;
  const pieces = [];

  pieces.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="8" fill="${escapeAttr(style.fill)}"/>`);

  if (style.header && style.headerFill !== 'none') {
    const radius = Math.min(8, cellH / 2, w / 2);
    pieces.push(`<path d="M ${fmt(x)} ${fmt(y + radius)} Q ${fmt(x)} ${fmt(y)} ${fmt(x + radius)} ${fmt(y)} H ${fmt(x + w - radius)} Q ${fmt(x + w)} ${fmt(y)} ${fmt(x + w)} ${fmt(y + radius)} V ${fmt(y + cellH)} H ${fmt(x)} Z" fill="${escapeAttr(style.headerFill)}"/>`);
  }

  if (!style.header && style.fill !== 'none') {
    pieces.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="8" fill="${escapeAttr(style.fill)}"/>`);
  }

  const gridStroke = escapeAttr(style.stroke);
  const gridOpacity = 0.42;

  for (let col = 1; col < cols; col += 1) {
    pieces.push(`<path d="M ${fmt(x + col * cellW)} ${fmt(y)} V ${fmt(y + h)}" fill="none" stroke="${gridStroke}" stroke-width="1" stroke-opacity="${gridOpacity}"/>`);
  }
  for (let row = 1; row < rows; row += 1) {
    pieces.push(`<path d="M ${fmt(x)} ${fmt(y + row * cellH)} H ${fmt(x + w)}" fill="none" stroke="${gridStroke}" stroke-width="1" stroke-opacity="${gridOpacity}"/>`);
  }

  const lineHeight = style.fontSize * 1.36;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (editing && editing.row === row && editing.col === col) continue;
      const value = cells[row] && cells[row][col] ? String(cells[row][col]) : '';
      if (!value.trim()) continue;
      const isHeader = style.header && row === 0;
      const weight = isHeader ? 600 : 400;
      const maxLines = Math.max(1, Math.floor((cellH - 10) / lineHeight));
      const lines = fitTextLines(value, Math.max(12, cellW - 18), style.fontSize, weight, false, maxLines, 1.36);
      if (!lines.some((line) => line !== '')) continue;
      const totalHeight = lines.length * lineHeight;
      const firstY = y + row * cellH + Math.max(5, (cellH - totalHeight) / 2) + lineHeight / 2;
      const textX = x + col * cellW + 10;
      pieces.push(`<text font-size="${style.fontSize}" font-weight="${weight}" fill="${escapeAttr(style.textColor)}" text-anchor="start" dominant-baseline="central" pointer-events="none">${lines
        .map((line, index) => `<tspan x="${fmt(textX)}" y="${fmt(firstY + index * lineHeight)}">${escapeHTML(line)}</tspan>`)
        .join('')}</text>`);
    }
  }

  pieces.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="8" fill="none" stroke="${escapeAttr(style.stroke)}" stroke-width="${style.strokeWidth}"/>`);

  return `<g class="el el-table" data-id="${escapeAttr(element.id)}" data-type="table">${pieces.join('')}</g>`;
}

function renderFileLink(element) {
  const { x, y, w, h } = element;
  const textWidth = Math.max(24, w - 68 - 36);
  const label = fitSingleLine(element.label || fileLinkDefaultLabel(element.url), textWidth, 14, 600);
  const pathText = fitSingleLine(element.url, textWidth, 11, 400);
  const labelY = y + h / 2 - 10;
  const pathY = y + h / 2 + 11;
  const iconTile = `<rect x="${fmt(x + 12)}" y="${fmt(y + 12)}" width="44" height="44" rx="11" fill="#eef2ff"/><svg x="${fmt(x + 23)}" y="${fmt(y + 23)}" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.link}</svg>`;
  const openIcon = `<circle cx="${fmt(x + w - 21)}" cy="${fmt(y + h / 2)}" r="14" fill="#f6f7fb"/><svg x="${fmt(x + w - 30)}" y="${fmt(y + h / 2 - 9)}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.externalLink}</svg>`;
  return `<g class="el el-filelink" data-id="${escapeAttr(element.id)}" data-type="filelink"><title>双击打开：${escapeHTML(element.url)}</title><rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="12" fill="#ffffff" stroke="#cfd6e4" stroke-width="1.5"/>${iconTile}<text x="${fmt(x + 68)}" y="${fmt(labelY)}" font-size="14" font-weight="600" fill="#1f2937" dominant-baseline="central" pointer-events="none">${escapeHTML(label)}</text><text x="${fmt(x + 68)}" y="${fmt(pathY)}" font-size="11" font-weight="400" fill="#7b8598" dominant-baseline="central" pointer-events="none">${escapeHTML(pathText)}</text>${openIcon}</g>`;
}

function renderMarkdown(element) {
  const layout = getMarkdownLayout(element);
  const { radius, background, border, paddingX, paddingTop, headerHeight } = MARKDOWN_STYLE;
  const headerCenterY = paddingTop + headerHeight / 2;
  const parts = [
    `<rect x="0" y="0" width="${fmt(element.w)}" height="${fmt(layout.height)}" rx="${fmt(radius)}" fill="${escapeAttr(background)}" stroke="${escapeAttr(border)}" stroke-width="1.5"/>`,
    `<svg x="${fmt(paddingX)}" y="${fmt(headerCenterY - 8)}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${escapeAttr(MARKDOWN_STYLE.accent)}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" aria-hidden="true">${ICONS.markdown}</svg>`,
    `<text x="${fmt(paddingX + 23)}" y="${fmt(headerCenterY)}" font-size="10" font-weight="700" letter-spacing=".08em" fill="${escapeAttr(MARKDOWN_STYLE.muted)}" dominant-baseline="central" pointer-events="none">${escapeHTML(MARKDOWN_STYLE.headerLabel)}</text>`
  ];

  for (const decoration of layout.decorations) {
    if (decoration.kind === 'rect') {
      const stroke = decoration.stroke ? ` stroke="${escapeAttr(decoration.stroke)}" stroke-width="${fmt(decoration.strokeWidth || 1)}"` : '';
      parts.push(
        `<rect x="${fmt(decoration.x)}" y="${fmt(decoration.y)}" width="${fmt(decoration.w)}" height="${fmt(decoration.h)}" rx="${fmt(decoration.rx || 0)}" fill="${escapeAttr(decoration.fill || 'none')}"${stroke} pointer-events="none"/>`
      );
    } else if (decoration.kind === 'path') {
      parts.push(`<path d="${decoration.d}" fill="${escapeAttr(decoration.fill || 'none')}" pointer-events="none"/>`);
    } else if (decoration.kind === 'line') {
      parts.push(
        `<line x1="${fmt(decoration.x1)}" y1="${fmt(decoration.y1)}" x2="${fmt(decoration.x2)}" y2="${fmt(decoration.y2)}" stroke="${escapeAttr(decoration.stroke)}" stroke-width="${fmt(decoration.strokeWidth || 1)}" pointer-events="none"/>`
      );
    }
  }

  for (const marker of layout.markers) {
    parts.push(
      `<text x="${fmt(marker.x)}" y="${fmt(marker.y)}" font-size="${fmt(marker.fontSize)}" font-weight="${marker.fontWeight}" fill="${escapeAttr(marker.fill)}" dominant-baseline="central" pointer-events="none">${escapeHTML(marker.text)}</text>`
    );
  }

  for (const line of layout.lines) {
    if (!line.segments.length) continue;
    const spans = line.segments
      .filter((segment) => segment.text)
      .map((segment) => {
        const attrs = [
          `x="${fmt(segment.x)}"`,
          `y="${fmt(segment.y)}"`,
          `font-size="${fmt(segment.fontSize)}"`,
          `font-weight="${segment.fontWeight}"`,
          `fill="${escapeAttr(segment.color)}"`
        ];
        if (segment.italic) attrs.push('font-style="italic"');
        if (segment.code) attrs.push(`font-family="${escapeAttr(MARKDOWN_STYLE.codeFont)}"`);
        const decorations = [];
        if ((segment.link && !segment.image) || segment.underline) decorations.push('underline');
        if (segment.strike) decorations.push('line-through');
        if (decorations.length) attrs.push(`text-decoration="${decorations.join(' ')}"`);
        return `<tspan ${attrs.join(' ')}>${escapeHTML(segment.text)}</tspan>`;
      })
      .join('');
    if (!spans) continue;
    parts.push(`<text xml:space="preserve" dominant-baseline="central" pointer-events="none">${spans}</text>`);
  }

  return `<g class="el el-markdown" data-id="${escapeAttr(element.id)}" data-type="markdown" transform="translate(${fmt(element.x)} ${fmt(element.y)})">${parts.join('')}</g>`;
}

function renderTodo(element) {
  const layout = getTodoLayout(element);
  const style = TODO_STYLE;
  const parts = [
    `<rect x="0" y="0" width="${fmt(element.w)}" height="${fmt(layout.height)}" rx="${style.radius}" fill="${escapeAttr(style.background)}" stroke="${escapeAttr(style.border)}" stroke-width="1.5"/>`,
    `<svg x="${style.paddingX}" y="${fmt(layout.headerCenterY - 8)}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${escapeAttr(style.accent)}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" aria-hidden="true">${ICONS.todo}</svg>`,
    `<text x="${style.paddingX + 24}" y="${fmt(layout.headerCenterY)}" font-size="${style.titleSize}" font-weight="700" fill="${escapeAttr(style.text)}" dominant-baseline="central" pointer-events="none">${escapeHTML(layout.title)}</text>`,
    `<text x="${fmt(element.w - style.paddingX)}" y="${fmt(layout.headerCenterY)}" font-size="${style.progressSize}" font-weight="500" fill="${escapeAttr(style.muted)}" text-anchor="end" dominant-baseline="central" pointer-events="none">${escapeHTML(layout.progressText)}</text>`,
    `<line x1="${style.paddingX}" y1="${fmt(layout.dividerY)}" x2="${fmt(element.w - style.paddingX)}" y2="${fmt(layout.dividerY)}" stroke="${escapeAttr(style.divider)}" stroke-width="1" pointer-events="none"/>`
  ];

  if (!layout.items.length) {
    parts.push(
      `<text x="${style.paddingX}" y="${fmt(layout.emptyY)}" font-size="${style.fontSize}" fill="${escapeAttr(style.emptyText)}" dominant-baseline="central" pointer-events="none">暂无待办事项</text>`
    );
  }

  for (const item of layout.items) {
    const done = item.done;
    const checkboxX = item.checkboxX;
    const checkboxY = item.checkboxY;
    const size = style.checkboxSize;
    parts.push(
      `<g class="todo-check" data-todo-toggle="true" data-todo-id="${escapeAttr(element.id)}" data-todo-item="${escapeAttr(item.id)}" pointer-events="all">` +
        `<rect x="${fmt(checkboxX - 4)}" y="${fmt(checkboxY - 4)}" width="${size + 8}" height="${size + 8}" fill="transparent"/>` +
        `<rect x="${fmt(checkboxX)}" y="${fmt(checkboxY)}" width="${size}" height="${size}" rx="4" fill="${done ? style.accent : '#ffffff'}" stroke="${done ? style.accent : style.checkboxBorder}" stroke-width="1.4"/>` +
        (done
          ? `<path d="M ${fmt(checkboxX + 4.4)} ${fmt(checkboxY + 9.2)} l 3.1 3.2 l 6.1 -6.4" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`
          : '') +
        '</g>'
    );
    const attrs = [
      `x="${fmt(item.textX)}"`,
      `font-size="${style.fontSize}"`,
      'font-weight="400"',
      `fill="${done ? style.doneText : style.text}"`,
      'dominant-baseline="central"',
      'pointer-events="none"'
    ];
    if (done) attrs.push('text-decoration="line-through"');
    parts.push(
      `<text ${attrs.join(' ')}>${item.lines
        .map((line, index) => `<tspan x="${fmt(item.textX)}" y="${fmt(item.firstLineY + index * item.lineHeight)}">${escapeHTML(line)}</tspan>`)
        .join('')}</text>`
    );
  }

  return `<g class="el el-todo" data-id="${escapeAttr(element.id)}" data-type="todo" transform="translate(${fmt(element.x)} ${fmt(element.y)})">${parts.join('')}</g>`;
}

function renderInk(element) {
  const d = inkPath(element.points);
  if (!d) return '';
  const hitWidth = Math.max(16, element.style.strokeWidth + 12);
  return `<g class="el el-ink" data-id="${escapeAttr(element.id)}" data-type="ink" transform="translate(${fmt(element.x)} ${fmt(element.y)})"><path d="${d}" fill="none" stroke="transparent" stroke-width="${hitWidth}" stroke-linecap="round" stroke-linejoin="round" pointer-events="stroke"/><path d="${d}" fill="none" stroke="${escapeAttr(element.style.stroke)}" stroke-width="${element.style.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${element.style.opacity}" pointer-events="none"/></g>`;
}

function renderLine(element) {
  if (lineTargetsOverlap(element)) return '';
  const geometry = getLineGeometry(element);
  const { stroke, strokeWidth, dashed, startArrow, endArrow } = element.style;
  const dash = dashed ? `stroke-dasharray="${Math.max(5, strokeWidth * 3.2)} ${Math.max(4, strokeWidth * 2.2)}"` : '';
  const hitWidth = Math.max(16, strokeWidth + 12);
  const arrowSize = 9 + strokeWidth * 1.8;
  const arrows = [];

  if (startArrow && vectorLength(geometry.startVector) > 0.5) {
    arrows.push(`<polygon points="${arrowHeadPoints(geometry.start, geometry.startVector, true, arrowSize)}" fill="${escapeAttr(stroke)}"/>`);
  }
  if (endArrow && vectorLength(geometry.endVector) > 0.5) {
    arrows.push(`<polygon points="${arrowHeadPoints(geometry.end, geometry.endVector, false, arrowSize)}" fill="${escapeAttr(stroke)}"/>`);
  }

  return `<g class="el el-line" data-id="${escapeAttr(element.id)}" data-type="line"><path d="${geometry.path}" fill="none" stroke="transparent" stroke-width="${hitWidth}" stroke-linecap="round" stroke-linejoin="round" pointer-events="stroke"/><path d="${geometry.path}" fill="none" stroke="${escapeAttr(stroke)}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ${dash}/>${arrows.join('')}</g>`;
}

function renderMindmap(element) {
  const layout = getMindLayout(element);
  const theme = MIND_THEMES[element.theme] || MIND_THEMES[0];
  const editingNode = state.editing && state.editing.elementId === element.id ? state.editing.nodeId : null;
  const wholeFrame = mindmapNeedsWholeConnectionFrame(element)
    ? `<rect class="mindmap-whole-link-frame" x="${fmt(layout.bounds.x - 6)}" y="${fmt(layout.bounds.y - 6)}" width="${fmt(layout.bounds.w + 12)}" height="${fmt(layout.bounds.h + 12)}" rx="12" fill="none" stroke="#0f766e" stroke-width="1.5" stroke-opacity=".85" stroke-dasharray="6 4" pointer-events="none"/>`
    : '';

  const edges = layout.edges.map((edge) => {
    const width = edge.depth === 1 ? 2.6 : 2.1;
    return `<path d="${edge.path}" fill="none" stroke="${escapeAttr(theme.line)}" stroke-width="${width}" stroke-linecap="round"/>`;
  });

  const nodes = layout.nodes.map((node) => {
    const paint = mindNodePaint(element, node.depth);
    const radius = node.depth === 0 ? Math.min(node.h / 2, 22) : Math.min(12, node.h / 2);
    let text = '';
    if (editingNode !== node.id) {
      const lineHeight = node.fontSize * 1.38;
      const totalHeight = node.lines.length * lineHeight;
      const firstY = node.y + (node.h - totalHeight) / 2 + lineHeight / 2;
      text = `<text x="${fmt(node.cx)}" y="${fmt(firstY)}" font-size="${node.fontSize}" font-weight="${node.weight}" fill="${paint.text}" text-anchor="middle" dominant-baseline="central" pointer-events="none">${node.lines
        .map((line, index) => `<tspan x="${fmt(node.cx)}" y="${fmt(firstY + index * lineHeight)}">${escapeHTML(line)}</tspan>`)
        .join('')}</text>`;
    }
    return `<g data-node-id="${escapeAttr(node.id)}" class="mind-node"><rect x="${fmt(node.x)}" y="${fmt(node.y)}" width="${fmt(node.w)}" height="${fmt(node.h)}" rx="${fmt(radius)}" fill="${paint.fill}" stroke="${paint.stroke}" stroke-width="${node.depth === 0 ? 1.4 : 1.3}"/>${text}</g>`;
  });

  return `<g class="el el-mind" data-id="${escapeAttr(element.id)}" data-type="mindmap"><g transform="translate(${fmt(element.x)} ${fmt(element.y)})">${wholeFrame}${edges.join('')}${nodes.join('')}</g></g>`;
}

function renderElement(element) {
  switch (element.type) {
    case 'shape':
      return renderShape(element);
    case 'text':
      return renderText(element);
    case 'table':
      return renderTable(element);
    case 'filelink':
      return renderFileLink(element);
    case 'markdown':
      return renderMarkdown(element);
    case 'todo':
      return renderTodo(element);
    case 'ink':
      return renderInk(element);
    case 'line':
      return renderLine(element);
    case 'mindmap':
      return renderMindmap(element);
    default:
      return '';
  }
}

function renderCanvas() {
  if (!app.world) return;
  const parts = [];
  for (const element of state.elements) {
    const markup = renderElement(element);
    if (markup) parts.push(markup);
  }
  app.world.innerHTML = parts.join('');
  renderComments();
}

function renderCommentBadge(group) {
  const bounds = getCommentWindowBounds(group.comments[0]);
  const count = group.comments.length;
  const radius = bounds.w / 2;
  const cx = bounds.x + radius;
  const cy = bounds.y + radius;
  const open = app.expandedCommentGroupKey === group.key;
  const fontSize = count >= 1000 ? 7 : count >= 100 ? 8 : count >= 10 ? 9 : 10.5;
  return `<g class="comment-badge${open ? ' is-open' : ''}" data-comment-group-key="${escapeAttr(group.key)}" data-comment-id="${escapeAttr(group.comments[0].id)}" data-comment-badge="1" role="button" tabindex="0" aria-expanded="${open ? 'true' : 'false'}" aria-label="${count} 条批注"><title>${count} 条批注 · 点击${open ? '收起' : '展开'} · 右键删除</title>
    <circle cx="${fmt(cx + 1)}" cy="${fmt(cy + 1.5)}" r="${fmt(radius)}" fill="${escapeAttr(COMMENT_STYLE.shadow)}" pointer-events="none"/>
    <circle class="comment-badge-bg" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(radius)}" fill="${escapeAttr(COMMENT_STYLE.accent)}" stroke="${escapeAttr(COMMENT_STYLE.background)}" stroke-width="1.5" pointer-events="all"/>
    <text x="${fmt(cx)}" y="${fmt(cy)}" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="#ffffff" dominant-baseline="central" pointer-events="none">${count}</text>
  </g>`;
}

function renderCommentGroupCard(group) {
  const bounds = getCommentGroupCardBounds(group);
  const x = bounds.x;
  const y = bounds.y;
  const cardBody = `<rect class="comment-card-shadow" x="${fmt(x + 1.5)}" y="${fmt(y + 2.5)}" width="${fmt(bounds.w)}" height="${fmt(bounds.h)}" rx="13" fill="${escapeAttr(COMMENT_STYLE.shadow)}" pointer-events="none"/>
    <rect class="comment-card-bg" x="${fmt(x)}" y="${fmt(y)}" width="${fmt(bounds.w)}" height="${fmt(bounds.h)}" rx="13" fill="${escapeAttr(COMMENT_STYLE.background)}" stroke="${escapeAttr(COMMENT_STYLE.border)}" stroke-width="1" pointer-events="all"/>`;
  const headerCenterY = y + COMMENT_STYLE.paddingY + COMMENT_STYLE.headerHeight / 2;
  const iconY = y + COMMENT_STYLE.paddingY + (COMMENT_STYLE.headerHeight - COMMENT_STYLE.iconSize) / 2;
  const header = `<svg x="${fmt(x + COMMENT_STYLE.paddingX)}" y="${fmt(iconY)}" width="${COMMENT_STYLE.iconSize}" height="${COMMENT_STYLE.iconSize}" viewBox="0 0 24 24" fill="none" stroke="${escapeAttr(COMMENT_STYLE.accent)}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" aria-hidden="true">${ICONS.comment}</svg>
    <text x="${fmt(x + COMMENT_STYLE.paddingX + COMMENT_STYLE.iconSize + 6)}" y="${fmt(headerCenterY)}" font-size="10.5" font-weight="700" letter-spacing=".04em" fill="${escapeAttr(COMMENT_STYLE.accent)}" dominant-baseline="central" pointer-events="none">${escapeHTML(COMMENT_STYLE.headerLabel)} ${group.comments.length}</text>`;
  const actionSize = 18;
  const actionY = y + COMMENT_STYLE.paddingY - 1;
  const closeX = x + bounds.w - COMMENT_STYLE.paddingX - actionSize;
  const actionIcon = 12;
  const closeIconY = actionY + (actionSize - actionIcon) / 2;
  const closeAction = `<g class="comment-card-action" data-comment-collapse="1" role="button" tabindex="0" aria-label="收起批注" pointer-events="all">
      <rect x="${fmt(closeX)}" y="${fmt(actionY)}" width="${actionSize}" height="${actionSize}" rx="6" fill="transparent" pointer-events="all"/>
      <svg x="${fmt(closeX + (actionSize - actionIcon) / 2)}" y="${fmt(closeIconY)}" width="${actionIcon}" height="${actionIcon}" viewBox="0 0 24 24" fill="none" stroke="${escapeAttr(COMMENT_STYLE.accent)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" aria-hidden="true">${ICONS.close}</svg>
    </g>`;
  const textTop = y + COMMENT_STYLE.paddingY + COMMENT_STYLE.headerHeight + COMMENT_STYLE.headerGap;
  const rows = bounds.rows.map((row, rowIndex) => {
    const rowTop = textTop + row.offset;
    const rowText = row.lines
      .map((line, lineIndex) => `<text x="${fmt(x + COMMENT_STYLE.paddingX)}" y="${fmt(rowTop + row.lineHeight * (lineIndex + 0.5))}" font-size="${COMMENT_STYLE.fontSize}" fill="${escapeAttr(COMMENT_STYLE.text)}" dominant-baseline="central" pointer-events="none">${escapeHTML(line)}</text>`)
      .join('');
    const divider = rowIndex < bounds.rows.length - 1
      ? `<path d="M ${fmt(x + COMMENT_STYLE.paddingX)} ${fmt(rowTop + row.height + 4)} H ${fmt(x + bounds.w - COMMENT_STYLE.paddingX)}" stroke="${escapeAttr(COMMENT_STYLE.border)}" stroke-width="1" stroke-opacity=".62" pointer-events="none"/>`
      : '';
    return `<g class="comment-row" data-comment-id="${escapeAttr(row.comment.id)}" data-comment-row="1">
      <rect class="comment-row-hit" x="${fmt(x + COMMENT_STYLE.paddingX)}" y="${fmt(rowTop)}" width="${fmt(bounds.w - COMMENT_STYLE.paddingX * 2)}" height="${fmt(row.height)}" fill="transparent" stroke="none" pointer-events="all"><title>点击编辑，右键删除</title></rect>
      ${rowText}${divider}
    </g>`;
  }).join('');
  return `<g class="comment-window comment-card" data-comment-group-key="${escapeAttr(group.key)}" data-comment-card="1" pointer-events="all"><title>点击条目编辑，右键条目删除</title>${cardBody}${header}${closeAction}${rows}</g>`;
}

function renderComments() {
  if (!app.commentLayer) return;
  app.world.querySelectorAll('.comment-layer-for-target').forEach((layer) => layer.remove());
  const groups = getCommentGroups();
  const byTarget = new Map();
  let freeMarkup = '';
  for (const group of groups) {
    const open = app.expandedCommentGroupKey === group.key;
    const badge = open ? '' : renderCommentBadge(group);
    const card = open ? renderCommentGroupCard(group) : '';
    if (group.targetId) {
      byTarget.set(group.targetId, `${byTarget.get(group.targetId) || ''}${badge}${card}`);
    } else {
      freeMarkup += badge + card;
    }
  }
  if (byTarget.size) {
    const targetGroups = new Map();
    for (const child of app.world.children) {
      if (child.classList && child.classList.contains('el') && child.dataset.id) targetGroups.set(child.dataset.id, child);
    }
    for (const [targetId, markup] of byTarget) {
      const target = targetGroups.get(targetId);
      if (target) target.insertAdjacentHTML('afterend', `<g class="comment-layer-for-target" data-comment-target="${escapeAttr(targetId)}">${markup}</g>`);
      else freeMarkup += markup;
    }
  }
  app.commentLayer.innerHTML = freeMarkup;
}

/* ---------- Overlay ---------- */

function localRectFromBounds(bounds) {
  return worldRectToLocal(bounds);
}

function handleCursor(handle) {
  return HANDLE_CURSORS[handle] || 'pointer';
}

function selectionBorder(rect, options = {}) {
  const dash = options.dashed ? ' stroke-dasharray="5 5"' : '';
  const fill = options.fill || 'none';
  const markup = `<rect class="selection-box" x="${fmt(rect.x)}" y="${fmt(rect.y)}" width="${fmt(rect.w)}" height="${fmt(rect.h)}" rx="${options.rx ?? 4}" fill="${fill}" stroke="${options.stroke || '#4f46e5'}" stroke-width="${options.strokeWidth || 1.5}"${dash} pointer-events="none"/>`;
  return options.transform ? `<g transform="${options.transform}" pointer-events="none">${markup}</g>` : markup;
}

function selectionFrameBounds(element) {
  if (!element) return { x: 0, y: 0, w: 0, h: 0 };
  if (element.type === 'text') {
    return {
      x: element.x - TEXT_FRAME_PAD,
      y: element.y - TEXT_FRAME_PAD,
      w: element.w + TEXT_FRAME_PAD * 2,
      h: element.h + TEXT_FRAME_PAD * 2
    };
  }
  return boundsOf(element);
}

function viewTransformString() {
  return `translate(${fmt(state.view.x)} ${fmt(state.view.y)}) scale(${fmt(state.view.scale)})`;
}

function selectionOutlineSpec(element) {
  switch (element.type) {
    case 'table':
      return { strokeWidth: element.style.strokeWidth, rx: 8 };
    case 'filelink':
      return { strokeWidth: 1.5, rx: 12 };
    case 'markdown':
      return { strokeWidth: 1.5, rx: MARKDOWN_STYLE.radius };
    case 'todo':
      return { strokeWidth: 1.5, rx: TODO_STYLE.radius };
    case 'text':
      return { strokeWidth: 1, rx: TEXT_FRAME_RADIUS };
    case 'mindmap':
      return { strokeWidth: 1.4, rx: 4, dashed: true };
    case 'ink':
      return { strokeWidth: 1.4, rx: 4 };
    default:
      return { strokeWidth: 1.4, rx: 4 };
  }
}

function renderElementSelectionOutline(element, transform) {
  if (element.type === 'shape') {
    const attrs = `class="selection-box" fill="none" stroke="#4f46e5" stroke-width="${fmt(element.style.strokeWidth)}" stroke-linejoin="round"`;
    return `<g transform="${transform}" pointer-events="none">${shapeGeometryMarkup(element.shape, element.x, element.y, element.w, element.h, attrs)}</g>`;
  }
  const spec = selectionOutlineSpec(element);
  const bounds = selectionFrameBounds(element);
  return selectionBorder(
    { x: bounds.x, y: bounds.y, w: bounds.w, h: bounds.h },
    { ...spec, transform, fill: 'none' }
  );
}

function renderHandle(handle, cx, cy) {
  return `<rect class="selection-handle" data-handle="${handle}" x="${fmt(cx - 4.5)}" y="${fmt(cy - 4.5)}" width="9" height="9" rx="2.5" fill="#ffffff" stroke="#4f46e5" stroke-width="1.6" style="cursor:${handleCursor(handle)}"/>`;
}

function renderSelection() {
  const selected = getSelectedElements();
  if (!selected.length) return [];

  const output = [];
  const multi = selected.length > 1;

  if (multi) {
    const groupBounds = unionBounds(selected.map(selectionFrameBounds));
    if (groupBounds) {
      output.push(selectionBorder(
        { x: groupBounds.x, y: groupBounds.y, w: groupBounds.w, h: groupBounds.h },
        { dashed: true, fill: 'rgba(79,70,229,0.035)', strokeWidth: 1.3, transform: viewTransformString() }
      ));
    }
  }

  for (const element of selected) {
    const bounds = selectionFrameBounds(element);
    const local = worldRectToLocal(bounds);

    if (element.type === 'line' && !multi) {
      if (lineTargetsOverlap(element)) continue;
      const geometry = getLineGeometry(element);
      const start = worldToLocal(geometry.start.x, geometry.start.y);
      const end = worldToLocal(geometry.end.x, geometry.end.y);
      output.push(`<circle class="selection-handle" data-handle="line-start" cx="${fmt(start.x)}" cy="${fmt(start.y)}" r="6" fill="#ffffff" stroke="#4f46e5" stroke-width="2" style="cursor:crosshair"/>`);
      output.push(`<circle class="selection-handle" data-handle="line-end" cx="${fmt(end.x)}" cy="${fmt(end.y)}" r="6" fill="#ffffff" stroke="#4f46e5" stroke-width="2" style="cursor:crosshair"/>`);
      continue;
    }

    const isMind = element.type === 'mindmap';
    if (isMind) {
      const hasActiveNode =
        !multi &&
        state.activeMind &&
        state.activeMind.mapId === element.id &&
        getMindLayout(element).nodeById.has(state.activeMind.nodeId);
      if (!hasActiveNode) {
        output.push(renderElementSelectionOutline(element, viewTransformString()));
      }
      if (!multi) output.push(renderConnectHandle(element, local));
      continue;
    }

    output.push(renderElementSelectionOutline(element, viewTransformString()));

    if (multi) continue;

    if (element.type === 'text' || element.type === 'filelink' || element.type === 'markdown' || element.type === 'todo') {
      output.push(renderHandle('w', local.x, local.y + local.h / 2));
      output.push(renderHandle('e', local.x + local.w, local.y + local.h / 2));
      output.push(renderConnectHandle(element, local));
      continue;
    }

    const positions = {
      nw: [local.x, local.y],
      n: [local.x + local.w / 2, local.y],
      ne: [local.x + local.w, local.y],
      e: [local.x + local.w, local.y + local.h / 2],
      se: [local.x + local.w, local.y + local.h],
      s: [local.x + local.w / 2, local.y + local.h],
      sw: [local.x, local.y + local.h],
      w: [local.x, local.y + local.h / 2]
    };
    for (const handle of ALL_HANDLES) {
      const [cx, cy] = positions[handle];
      output.push(renderHandle(handle, cx, cy));
    }

    if (element.type === 'shape' && FLOW_SUCCESSOR_SHAPES.has(element.shape)) {
      output.push(renderFlowSuccessorButton(element, local));
    }
    output.push(renderConnectHandle(element, local));
  }

  return output;
}

function renderConnectHandle(element, local) {
  const maxVisibleX = (app.svg && app.svg.clientWidth) || Infinity;
  const maxVisibleY = (app.svg && app.svg.clientHeight) || Infinity;
  let cx = local.x + local.w + 22;
  let cy = local.y + local.h / 2;
  if (cx + 14 > maxVisibleX) cx = local.x - 22;
  cx = clamp(cx, 18, Math.max(18, maxVisibleX - 18));
  cy = clamp(cy, 18, Math.max(18, maxVisibleY - 18));
  return `<g class="connect-handle" data-handle="connect" data-id="${escapeAttr(element.id)}" pointer-events="all"><title>拖出连接线 · 拖到空白处可新建形状</title><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="10" fill="#4f46e5" stroke="#ffffff" stroke-width="1.4"/><svg x="${fmt(cx - 6.5)}" y="${fmt(cy - 6.5)}" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.line}</svg></g>`;
}

function renderFlowSuccessorButton(element, local) {
  const maxVisibleX = (app.svg && app.svg.clientWidth) || Infinity;
  const maxVisibleY = (app.svg && app.svg.clientHeight) || Infinity;
  let cx = local.x + local.w + 18;
  let cy = local.y + local.h + 18;
  if (cx + 14 > maxVisibleX) cx = local.x - 18;
  if (cy + 14 > maxVisibleY) cy = local.y - 18;
  cx = clamp(cx, 18, Math.max(18, maxVisibleX - 18));
  cy = clamp(cy, 18, Math.max(18, maxVisibleY - 18));
  return `<g class="flow-successor-action" data-action="flow-add-successor" data-id="${escapeAttr(element.id)}" pointer-events="all"><title>添加后续处理框</title><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="11" fill="#4f46e5" stroke="#ffffff" stroke-width="1.4"/><path d="M ${fmt(cx - 4.5)} ${fmt(cy)} H ${fmt(cx + 4.5)} M ${fmt(cx)} ${fmt(cy - 4.5)} V ${fmt(cy + 4.5)}" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/></g>`;
}

function renderCandidateHighlight() {
  if (!interaction || !interaction.candidateId) return [];
  const target = getAttachTargetById(interaction.candidateId, interaction.candidateNodeId || null);
  if (!target) return [];
  const local = worldRectToLocal(target.bounds);
  return [selectionBorder(local, {
    dashed: true,
    fill: 'rgba(79,70,229,0.06)',
    strokeWidth: 2,
    rx: 6
  }), `<rect x="${fmt(local.x - 5)}" y="${fmt(local.y - 5)}" width="${fmt(local.w + 10)}" height="${fmt(local.h + 10)}" rx="9" fill="none" stroke="rgba(79,70,229,0.22)" stroke-width="6" pointer-events="none"/>`];
}

function renderActiveMindNode() {
  const active = state.activeMind;
  if (!active) return [];
  const map = getElement(active.mapId);
  if (!map || map.type !== 'mindmap' || !state.selectedIds.includes(map.id)) return [];
  const layout = getMindLayout(map);
  const node = layout.nodeById.get(active.nodeId);
  if (!node) return [];
  const worldNode = {
    x: map.x + node.x,
    y: map.y + node.y,
    w: node.w,
    h: node.h
  };
  const local = worldRectToLocal(worldNode);
  const maxVisibleX = (app.svg && app.svg.clientWidth) || Infinity;
  const maxVisibleY = (app.svg && app.svg.clientHeight) || Infinity;
  const buttonY = clamp(local.y + local.h / 2, 20, Math.max(20, maxVisibleY - 20));
  const edgeGap = 18;
  const buttonGap = 28;
  let plusX = local.x + local.w + edgeGap;
  let deleteX = plusX + buttonGap;
  if (deleteX + 13 > maxVisibleX) {
    plusX = local.x - edgeGap;
    deleteX = plusX - buttonGap;
  }
  const treeInfo = node.depth === 0 ? null : findMindNode(map.tree, node.id);
  const deleteTitle = node.depth === 0 ? '删除整个导图' : treeInfo && treeInfo.node.children.length ? '删除主题及其子主题' : '删除主题';
  return [
    `<g class="mind-node-action" data-action="mind-add-child" data-map-id="${escapeAttr(map.id)}" data-node-id="${escapeAttr(node.id)}" pointer-events="all"><title>添加子主题</title><circle cx="${fmt(plusX)}" cy="${fmt(buttonY)}" r="11" fill="#4f46e5" stroke="#ffffff" stroke-width="1.4"/><path d="M ${fmt(plusX - 4.5)} ${fmt(buttonY)} H ${fmt(plusX + 4.5)} M ${fmt(plusX)} ${fmt(buttonY - 4.5)} V ${fmt(buttonY + 4.5)}" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/></g>`,
    `<g class="mind-node-action" data-action="mind-delete-node" data-map-id="${escapeAttr(map.id)}" data-node-id="${escapeAttr(node.id)}" pointer-events="all"><title>${deleteTitle}</title><circle cx="${fmt(deleteX)}" cy="${fmt(buttonY)}" r="11" fill="#ffffff" stroke="#efb2b2" stroke-width="1.4"/><svg x="${fmt(deleteX - 6)}" y="${fmt(buttonY - 6)}" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#d33b3b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.trash}</svg></g>`
  ];
}

function renderLockIndicators() {
  return state.elements
    .filter((element) => element.locked)
    .map((element) => {
      const bounds = boundsOf(element);
      const x = bounds.x - 8;
      const y = bounds.y - 8;
      return `<g class="lock-marker" transform="translate(${fmt(x)} ${fmt(y)})" pointer-events="none"><rect width="18" height="18" rx="5" fill="#fff7ed" stroke="#ea580c" stroke-width="1.1"/><svg x="3" y="3" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.lock}</svg></g>`;
    });
}

function renderActiveMindHighlight() {
  const active = state.activeMind;
  if (!active) return [];
  const map = getElement(active.mapId);
  if (!map || map.type !== 'mindmap' || state.selectedIds.length !== 1 || state.selectedIds[0] !== map.id) return [];
  const layout = getMindLayout(map);
  const node = layout.nodeById.get(active.nodeId);
  if (!node) return [];
  const theme = MIND_THEMES[map.theme] || MIND_THEMES[0];
  const radius = node.depth === 0 ? Math.min(node.h / 2, 22) : Math.min(12, node.h / 2);
  const color = node.depth === 0 ? '#ffffff' : theme.accent;
  const width = node.depth === 0 ? 1.4 : 1.3;
  return [
    `<rect class="mind-node-highlight" x="${fmt(map.x + node.x)}" y="${fmt(map.y + node.y)}" width="${fmt(node.w)}" height="${fmt(node.h)}" rx="${fmt(radius)}" fill="none" stroke="${color}" stroke-width="${width}" pointer-events="none"/>`
  ];
}

function renderMarquee() {
  if (!interaction || interaction.kind !== 'marquee') return [];
  const start = worldToLocal(interaction.startWorld.x, interaction.startWorld.y);
  const current = worldToLocal(interaction.currentWorld.x, interaction.currentWorld.y);
  const x = Math.min(start.x, current.x);
  const y = Math.min(start.y, current.y);
  const w = Math.abs(current.x - start.x);
  const h = Math.abs(current.y - start.y);
  return [`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="rgba(79,70,229,0.075)" stroke="#4f46e5" stroke-width="1.2" stroke-dasharray="5 4" pointer-events="none"/>`];
}

function renderOverlay() {
  if (!app.overlay) return;
  if (state.editing) {
    if (app.worldOverlay) app.worldOverlay.innerHTML = '';
    app.overlay.innerHTML = '';
    updateSelectionQuickbar();
    return;
  }

  if (app.worldOverlay) {
    app.worldOverlay.innerHTML = [...renderActiveMindHighlight(), ...renderLockIndicators()].join('');
  }

  const parts = [];
  parts.push(...renderMarquee());
  parts.push(...renderCandidateHighlight());
  parts.push(...renderSelection());

  if (state.selectedIds.length === 1) {
    parts.push(...renderActiveMindNode());
  }

  app.overlay.innerHTML = parts.join('');
  updateSelectionQuickbar();
}

/* ---------- Viewport, background and chrome-adjacent bits ---------- */

function syncZoomLabel() {
  const label = document.getElementById('zoom-label');
  if (label) label.textContent = `${Math.round(state.view.scale * 100)}%`;
}

function syncEmptyState() {
  const empty = document.getElementById('empty-state');
  if (!empty) return;
  empty.hidden =
    state.elements.length > 0 ||
    (Array.isArray(state.comments) && state.comments.length > 0) ||
    Boolean(state.editing);
}

function updateBackground() {
  const wrap = app.canvasWrap;
  if (!wrap) return;
  const backgroundColor = validColor(state.backgroundColor, CANVAS_BG_DEFAULT, false);
  const pattern = canvasPatternColors(backgroundColor);
  wrap.style.backgroundColor = backgroundColor;
  wrap.style.setProperty('--canvas-dot', pattern.dot);
  wrap.style.setProperty('--canvas-grid', pattern.grid);
  wrap.dataset.bg = state.background;
  if (state.background === 'plain') {
    wrap.style.backgroundImage = 'none';
    wrap.style.backgroundSize = '';
    wrap.style.backgroundPosition = '';
    return;
  }
  wrap.style.backgroundImage = '';
  const tile = state.background === 'grid' ? 28 : 24;
  const size = Math.max(2, tile * state.view.scale);
  wrap.style.backgroundSize = `${size}px ${size}px`;
  wrap.style.backgroundPosition = `${state.view.x}px ${state.view.y}px`;
}

function updateViewTransform() {
  const transform = `translate(${fmt(state.view.x)} ${fmt(state.view.y)}) scale(${fmt(state.view.scale)})`;
  if (app.world) {
    app.world.setAttribute('transform', transform);
  }
  if (app.worldOverlay) app.worldOverlay.setAttribute('transform', transform);
  if (app.commentLayer) app.commentLayer.setAttribute('transform', transform);
  if (app.svg) app.svg.dataset.tool = state.tool || 'select';
}

function renderAll() {
  cancelCommentOpenAnimation();
  updateViewTransform();
  renderCanvas();
  renderOverlay();
  updateBackground();
  syncZoomLabel();
  syncEmptyState();
}

function applyViewport() {
  updateViewTransform();
  renderOverlay();
  updateBackground();
  syncZoomLabel();
}
