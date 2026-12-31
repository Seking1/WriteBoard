'use strict';

/* ==========================================================================
   墨板 · Markdown 卡片的解析与排版
   ========================================================================== */

const MARKDOWN_DEFAULT_WIDTH = 440;
const MARKDOWN_MIN_WIDTH = 220;
const MARKDOWN_MAX_WIDTH = 1400;

const MARKDOWN_STYLE = {
  paddingX: 22,
  paddingTop: 12,
  headerHeight: 20,
  contentGap: 8,
  paddingBottom: 22,
  blockGap: 10,
  radius: 14,
  background: '#ffffff',
  border: '#d7dfec',
  accent: '#4f46e5',
  text: '#1f2937',
  muted: '#64748b',
  quoteText: '#475569',
  quoteBar: '#c7d2fe',
  codeText: '#0f766e',
  codeBackground: '#f6f8fc',
  codeBorder: '#e2e8f2',
  tableBorder: '#e1e7f1',
  tableHeaderBackground: '#f8fafc',
  rule: '#e3e8f0',
  baseFontSize: 15,
  headerLabel: 'MARKDOWN',
  codeFont: "'Cascadia Code', 'SFMono-Regular', Consolas, 'Liberation Mono', monospace"
};

const markdownLayoutCache = new WeakMap();

const MARKDOWN_INLINE_RULES = [
  '(`+)([\\s\\S]*?)\\1',
  '!\\[([^\\]]*)\\]\\(([^)\\s]+(?:\\s+"[^"]*")?)\\)',
  '\\[([^\\]]*)\\]\\(([^)\\s]+(?:\\s+"[^"]*")?)\\)',
  '\\*\\*\\*(?!\\s)([\\s\\S]+?)(?<!\\s)\\*\\*\\*',
  '(?<![\\p{L}\\p{N}])___(?!\\s)([\\s\\S]+?)(?<!\\s)___(?![\\p{L}\\p{N}])',
  '\\*\\*(?!\\s)([\\s\\S]+?)(?<!\\s)\\*\\*',
  '(?<![\\p{L}\\p{N}])__(?!\\s)([\\s\\S]+?)(?<!\\s)__(?![\\p{L}\\p{N}])',
  '~~(?!\\s)([\\s\\S]+?)(?<!\\s)~~',
  '\\*(?!\\s)([^*\\n]+?)(?<!\\s)\\*',
  '(?<![\\p{L}\\p{N}])_(?!\\s)([^_\\n]+?)(?<!\\s)_(?![\\p{L}\\p{N}])',
  '\\\\([\\\\`*_{}\\[\\]()#+\\-.!])',
  '<u>([\\s\\S]+?)</u>'
].join('|');

const MARKDOWN_INLINE_TOKEN_RE = /[A-Za-z0-9_@#$%&+\-*/().,;:!?'"`~=|\\[\]{}<>]+|\s+|./gu;
const MARKDOWN_HEADING_RE = /^\s{0,3}(#{1,6})\s+(.*)$/;
const MARKDOWN_HR_RE = /^\s{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const MARKDOWN_QUOTE_RE = /^\s{0,3}>\s?/;
const MARKDOWN_LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const MARKDOWN_FENCE_START_RE = /^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)\s*$/;
const MARKDOWN_FENCE_END_RE = /^\s{0,3}(`{3,}|~{3,})\s*$/;

/* ---------- Inline parsing ---------- */

function cleanMarkdownTarget(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/\s+(?:"[^"]*"|'[^']*')$/u, '')
    .trim();
}

function pushMarkdownRun(runs, run) {
  if (!run || !run.text) return;
  const last = runs[runs.length - 1];
  if (
    last &&
    last.bold === run.bold &&
    last.italic === run.italic &&
    last.code === run.code &&
    last.link === run.link &&
    last.strike === run.strike &&
    last.underline === run.underline &&
    last.image === run.image
  ) {
    last.text += run.text;
    return;
  }
  runs.push(run);
}

function parseInlineMarkdown(text, base = {}, depth = 0) {
  const source = String(text ?? '');
  if (!source) return [];

  const inherited = {
    bold: Boolean(base.bold),
    italic: Boolean(base.italic),
    code: Boolean(base.code),
    link: typeof base.link === 'string' ? base.link : '',
    strike: Boolean(base.strike),
    underline: Boolean(base.underline),
    image: Boolean(base.image)
  };
  if (depth > 8) return [{ ...inherited, text: source }];

  const pattern = new RegExp(MARKDOWN_INLINE_RULES, 'gu');
  const runs = [];
  let cursor = 0;
  let match;

  const addPlain = (value) => {
    if (value) pushMarkdownRun(runs, { ...inherited, text: value });
  };

  while ((match = pattern.exec(source))) {
    if (match.index > cursor) addPlain(source.slice(cursor, match.index));

    if (match[1] !== undefined) {
      let codeText = match[2] || '';
      if (codeText.length >= 2 && codeText.startsWith(' ') && codeText.endsWith(' ') && codeText.trim()) {
        codeText = codeText.slice(1, -1);
      }
      if (codeText) pushMarkdownRun(runs, { ...inherited, code: true, image: false, text: codeText });
    } else if (match[3] !== undefined) {
      const alt = (match[3] || '').trim();
      const target = cleanMarkdownTarget(match[4]);
      const label = alt ? `[图片：${alt}]` : '[图片]';
      pushMarkdownRun(runs, { ...inherited, image: true, code: false, link: target, text: label });
    } else if (match[5] !== undefined) {
      const label = match[5] || '';
      const target = cleanMarkdownTarget(match[6]);
      const inner = parseInlineMarkdown(label || target, { ...inherited, link: target }, depth + 1);
      for (const run of inner) pushMarkdownRun(runs, run);
    } else if (match[7] !== undefined) {
      for (const run of parseInlineMarkdown(match[7], { ...inherited, bold: true, italic: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[8] !== undefined) {
      for (const run of parseInlineMarkdown(match[8], { ...inherited, bold: true, italic: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[9] !== undefined) {
      for (const run of parseInlineMarkdown(match[9], { ...inherited, bold: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[10] !== undefined) {
      for (const run of parseInlineMarkdown(match[10], { ...inherited, bold: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[11] !== undefined) {
      for (const run of parseInlineMarkdown(match[11], { ...inherited, strike: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[12] !== undefined) {
      for (const run of parseInlineMarkdown(match[12], { ...inherited, italic: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[13] !== undefined) {
      for (const run of parseInlineMarkdown(match[13], { ...inherited, italic: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    } else if (match[14] !== undefined) {
      addPlain(match[14]);
    } else if (match[15] !== undefined) {
      for (const run of parseInlineMarkdown(match[15], { ...inherited, underline: true, image: false }, depth + 1)) {
        pushMarkdownRun(runs, run);
      }
    }

    cursor = pattern.lastIndex || match.index + match[0].length;
  }

  if (cursor < source.length) addPlain(source.slice(cursor));
  return runs;
}

/* ---------- Block parsing ---------- */

function splitMarkdownTableRow(line) {
  let text = String(line ?? '').trim();
  if (!text) return [];
  if (text.startsWith('|')) text = text.slice(1);
  if (text.endsWith('|')) text = text.slice(0, -1);
  const cells = [];
  let current = '';
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '\\' && text[index + 1] === '|') {
      current += '|';
      index += 1;
    } else if (character === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += character;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isMarkdownTableSeparator(line) {
  if (!line || !line.includes('|') || !line.includes('-')) return false;
  const cells = splitMarkdownTableRow(line);
  if (!cells.length) return false;
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell.replace(/[ \t]/g, '')));
}

function markdownTableAlignments(cells) {
  return cells.map((cell) => {
    const value = cell.replace(/[ \t]/g, '');
    if (value.startsWith(':') && value.endsWith(':')) return 'center';
    if (value.endsWith(':')) return 'right';
    if (value.startsWith(':')) return 'left';
    return 'left';
  });
}

function parseMarkdownListItem(line) {
  const match = line.match(MARKDOWN_LIST_RE);
  if (!match) return null;
  const indentText = match[1].replace(/\t/g, '  ');
  const depth = Math.min(3, Math.floor(indentText.length / 2));
  const marker = match[2];
  const ordered = /^\d/.test(marker);
  let content = match[3];
  let task = null;
  const taskMatch = content.match(/^\[([ xX])\]\s+(.*)$/);
  if (taskMatch) {
    task = taskMatch[1].toLowerCase() === 'x';
    content = taskMatch[2];
  }
  return {
    depth,
    ordered,
    number: ordered ? Number.parseInt(marker, 10) || 1 : null,
    task,
    runs: parseInlineMarkdown(content.trim())
  };
}

function markdownLineIsBlockStart(lines, index) {
  const line = lines[index];
  if (line === undefined) return false;
  if (!line.trim()) return true;
  if (MARKDOWN_FENCE_START_RE.test(line)) return true;
  if (MARKDOWN_HEADING_RE.test(line)) return true;
  if (MARKDOWN_HR_RE.test(line)) return true;
  if (MARKDOWN_QUOTE_RE.test(line)) return true;
  if (MARKDOWN_LIST_RE.test(line)) return true;
  if (line.includes('|') && index + 1 < lines.length && isMarkdownTableSeparator(lines[index + 1])) return true;
  return false;
}

function parseMarkdownTable(lines, start) {
  const headerCells = splitMarkdownTableRow(lines[start]);
  const separatorCells = splitMarkdownTableRow(lines[start + 1]);
  if (!headerCells.length || !separatorCells.length) return null;

  const columns = headerCells.length;
  const align = [];
  for (let index = 0; index < columns; index += 1) {
    align.push(markdownTableAlignments([separatorCells[index] || '---'])[0]);
  }

  const rows = [];
  let index = start + 2;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim() || !line.includes('|')) break;
    const cells = splitMarkdownTableRow(line);
    const row = [];
    for (let column = 0; column < columns; column += 1) {
      const cell = cells[column] || '';
      row.push(parseInlineMarkdown(cell.trim()));
    }
    rows.push(row);
    index += 1;
  }

  return {
    block: {
      type: 'table',
      align,
      header: headerCells.map((cell) => parseInlineMarkdown(cell.trim())),
      rows
    },
    next: index
  };
}

function parseMarkdown(source) {
  const normalized = String(source ?? '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(MARKDOWN_FENCE_START_RE);
    if (fence) {
      const marker = fence[1];
      const fenceCharacter = marker[0];
      const codeLines = [];
      index += 1;
      while (index < lines.length) {
        const closing = lines[index].match(MARKDOWN_FENCE_END_RE);
        if (closing && closing[1][0] === fenceCharacter && closing[1].length >= marker.length) {
          index += 1;
          break;
        }
        codeLines.push(lines[index]);
        index += 1;
      }
      blocks.push({ type: 'code', lang: fence[2] || '', lines: codeLines.length ? codeLines : [''] });
      continue;
    }

    const heading = line.match(MARKDOWN_HEADING_RE);
    if (heading) {
      const text = heading[2].replace(/[ \t]+#+[ \t]*$/u, '').trim();
      blocks.push({ type: 'paragraph', role: 'heading', level: heading[1].length, lines: [parseInlineMarkdown(text)] });
      index += 1;
      continue;
    }

    if (MARKDOWN_HR_RE.test(line)) {
      blocks.push({ type: 'hr' });
      index += 1;
      continue;
    }

    if (MARKDOWN_QUOTE_RE.test(line)) {
      const quoteLines = [];
      while (index < lines.length && MARKDOWN_QUOTE_RE.test(lines[index])) {
        const content = lines[index].replace(MARKDOWN_QUOTE_RE, '').trim();
        if (content) quoteLines.push(parseInlineMarkdown(content));
        index += 1;
      }
      if (quoteLines.length) blocks.push({ type: 'quote', lines: quoteLines });
      continue;
    }

    if (MARKDOWN_LIST_RE.test(line)) {
      const items = [];
      while (index < lines.length) {
        const item = parseMarkdownListItem(lines[index]);
        if (!item) break;
        items.push(item);
        index += 1;
      }
      if (items.length) blocks.push({ type: 'list', items });
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && isMarkdownTableSeparator(lines[index + 1])) {
      const parsed = parseMarkdownTable(lines, index);
      if (parsed) {
        blocks.push(parsed.block);
        index = parsed.next;
        continue;
      }
    }

    const paragraphLines = [];
    while (index < lines.length) {
      const current = lines[index];
      if (!current.trim()) break;
      if (paragraphLines.length > 0 && markdownLineIsBlockStart(lines, index)) break;
      paragraphLines.push(parseInlineMarkdown(current.trim()));
      index += 1;
    }
    if (paragraphLines.length) {
      blocks.push({ type: 'paragraph', role: 'body', lines: paragraphLines });
    } else {
      blocks.push({ type: 'paragraph', role: 'body', lines: [parseInlineMarkdown(line.trim())] });
      index += 1;
    }
  }

  return blocks;
}

/* ---------- Layout ---------- */

function markdownFontString(style) {
  return `${style.italic ? 'italic ' : ''}${style.fontWeight} ${style.fontSize}px ${style.code ? MARKDOWN_STYLE.codeFont : FONT_FAMILY}`;
}

function measureMarkdownToken(token, ctx) {
  ctx.font = markdownFontString(token);
  return ctx.measureText(token.text).width;
}

function measureMarkdownText(text, style, ctx) {
  ctx.font = markdownFontString(style);
  return ctx.measureText(text).width;
}

function sameMarkdownSegmentStyle(first, second) {
  return (
    first.fontSize === second.fontSize &&
    first.fontWeight === second.fontWeight &&
    first.italic === second.italic &&
    first.code === second.code &&
    first.link === second.link &&
    first.strike === second.strike &&
    first.underline === second.underline &&
    first.image === second.image &&
    first.color === second.color
  );
}

function markdownTokenStyle(run, options) {
  const baseSize = options.fontSize;
  const code = Boolean(run.code);
  return {
    fontSize: code ? Math.max(10, baseSize - 1) : baseSize,
    fontWeight: run.bold ? 700 : options.fontWeight,
    italic: Boolean(run.italic),
    code,
    link: run.link || '',
    strike: Boolean(run.strike),
    underline: Boolean(run.underline),
    image: Boolean(run.image),
    color: run.image
      ? MARKDOWN_STYLE.muted
      : run.link
        ? MARKDOWN_STYLE.accent
        : code
          ? MARKDOWN_STYLE.codeText
          : options.color
  };
}

function wrapMarkdownRuns(runs, maxWidth, options = {}) {
  const widthLimit = Math.max(24, maxWidth);
  const settings = {
    fontSize: options.fontSize || MARKDOWN_STYLE.baseFontSize,
    fontWeight: options.fontWeight || 400,
    color: options.color || MARKDOWN_STYLE.text
  };
  const ctx = getMeasureContext();
  const tokens = [];

  for (const run of runs) {
    if (!run || !run.text) continue;
    const style = markdownTokenStyle(run, settings);
    const pieces = run.code ? Array.from(run.text) : run.text.match(MARKDOWN_INLINE_TOKEN_RE) || [];
    for (const piece of pieces) {
      if (!piece) continue;
      tokens.push({ ...style, text: piece });
    }
  }

  if (!tokens.length) return [{ segments: [], width: 0 }];

  const lines = [];
  let current = { segments: [], width: 0 };
  let pendingSpace = null;

  const flush = () => {
    if (current.segments.length) {
      lines.push({ segments: current.segments, width: current.width });
    }
    current = { segments: [], width: 0 };
    pendingSpace = null;
  };

  const pushSegment = (token, text, width) => {
    const last = current.segments[current.segments.length - 1];
    if (last && sameMarkdownSegmentStyle(last, token)) {
      last.text += text;
      last.width += width;
      return;
    }
    current.segments.push({
      text,
      width,
      fontSize: token.fontSize,
      fontWeight: token.fontWeight,
      italic: token.italic,
      code: token.code,
      link: token.link,
      strike: token.strike,
      underline: token.underline,
      image: token.image,
      color: token.color
    });
  };

  for (const token of tokens) {
    if (/^\s+$/u.test(token.text)) {
      if (current.segments.length) pendingSpace = token;
      continue;
    }

    if (pendingSpace && current.segments.length === 0) pendingSpace = null;
    const spaceWidth = pendingSpace ? measureMarkdownToken(pendingSpace, ctx) : 0;
    const tokenWidth = measureMarkdownToken(token, ctx);

    if (current.segments.length && current.width + spaceWidth + tokenWidth > widthLimit) {
      flush();
    }
    if (current.segments.length === 0) pendingSpace = null;

    if (tokenWidth > widthLimit) {
      if (current.segments.length) flush();
      for (const character of Array.from(token.text)) {
        const characterToken = { ...token, text: character };
        const characterWidth = measureMarkdownToken(characterToken, ctx);
        if (current.segments.length && current.width + characterWidth > widthLimit) flush();
        pushSegment(characterToken, character, characterWidth);
        current.width += characterWidth;
      }
      continue;
    }

    if (pendingSpace) {
      const pendingWidth = measureMarkdownToken(pendingSpace, ctx);
      pushSegment(pendingSpace, ' ', pendingWidth);
      current.width += pendingWidth;
      pendingSpace = null;
    }
    pushSegment(token, token.text, tokenWidth);
    current.width += tokenWidth;
  }

  if (current.segments.length) flush();
  if (!lines.length) lines.push({ segments: [], width: 0 });
  return lines;
}

function wrapMarkdownCodeLine(line, maxWidth, fontSize) {
  const text = String(line ?? '').replace(/\t/g, '    ');
  if (!text) return [''];
  const style = { fontSize, fontWeight: 400, italic: false, code: true };
  const ctx = getMeasureContext();
  const measure = (value) => measureMarkdownText(value, style, ctx);

  if (measure(text) <= maxWidth) return [text];

  const leading = (text.match(/^\s*/u) || [''])[0];
  const content = text.slice(leading.length);
  const pieces = [];
  let currentLine = leading;

  for (const character of Array.from(content)) {
    const candidate = currentLine + character;
    if (measure(candidate) > maxWidth && currentLine.length > leading.length) {
      pieces.push(currentLine.replace(/\s+$/u, ''));
      currentLine = leading + character;
    } else if (measure(candidate) > maxWidth && currentLine === leading) {
      pieces.push(currentLine);
      currentLine = character;
    } else {
      currentLine = candidate;
    }
  }
  if (currentLine || !pieces.length) pieces.push(currentLine.replace(/\s+$/u, ''));
  return pieces;
}

function addMarkdownWrappedLine(layout, line, x, yCenter, maxWidth, align = 'left') {
  if (!line.segments.length) return;
  let offset = 0;
  if (align === 'center') offset = Math.max(0, (maxWidth - line.width) / 2);
  else if (align === 'right') offset = Math.max(0, maxWidth - line.width);

  let cursor = x + offset;
  const segments = line.segments.map((segment) => {
    const placed = { ...segment, x: cursor, y: yCenter };
    cursor += segment.width;
    return placed;
  });
  layout.lines.push({ y: yCenter, segments });
}

function addMarkdownMarker(layout, marker) {
  layout.markers.push(marker);
}

function buildMarkdownLayout(source, width) {
  const blocks = parseMarkdown(source);
  const layout = {
    width,
    height: 0,
    lines: [],
    decorations: [],
    markers: []
  };
  const contentX = MARKDOWN_STYLE.paddingX;
  const contentWidth = Math.max(80, width - MARKDOWN_STYLE.paddingX * 2);
  const contentTop = MARKDOWN_STYLE.paddingTop + MARKDOWN_STYLE.headerHeight + MARKDOWN_STYLE.contentGap;
  let y = contentTop;
  let firstBlock = true;

  for (const block of blocks) {
    if (!firstBlock) y += MARKDOWN_STYLE.blockGap;
    firstBlock = false;

    if (block.type === 'paragraph' && block.role === 'heading') {
      const sizes = [26, 22, 19, 17, 15.5, 14];
      const weights = [700, 700, 700, 600, 600, 600];
      const level = Math.max(1, Math.min(6, block.level));
      const fontSize = sizes[level - 1];
      const lineHeight = fontSize * 1.38;
      for (const lineRuns of block.lines) {
        const wrapped = wrapMarkdownRuns(lineRuns, contentWidth, {
          fontSize,
          fontWeight: weights[level - 1],
          color: MARKDOWN_STYLE.text
        });
        for (const line of wrapped) {
          addMarkdownWrappedLine(layout, line, contentX, y + lineHeight / 2, contentWidth);
          y += lineHeight;
        }
      }
      continue;
    }

    if (block.type === 'paragraph') {
      const fontSize = MARKDOWN_STYLE.baseFontSize;
      const lineHeight = fontSize * 1.65;
      for (const lineRuns of block.lines) {
        const wrapped = wrapMarkdownRuns(lineRuns, contentWidth, {
          fontSize,
          fontWeight: 400,
          color: MARKDOWN_STYLE.text
        });
        for (const line of wrapped) {
          addMarkdownWrappedLine(layout, line, contentX, y + lineHeight / 2, contentWidth);
          y += lineHeight;
        }
      }
      continue;
    }

    if (block.type === 'list') {
      const fontSize = MARKDOWN_STYLE.baseFontSize;
      const lineHeight = fontSize * 1.6;
      let firstItem = true;
      for (const item of block.items) {
        if (!firstItem) y += 3;
        firstItem = false;
        const depth = Math.max(0, Math.min(3, item.depth || 0));
        const indent = 4 + depth * 18;
        const markerWidth = 24;
        const textX = contentX + indent + markerWidth;
        const textWidth = Math.max(40, contentWidth - indent - markerWidth);
        const wrapped = wrapMarkdownRuns(item.runs, textWidth, {
          fontSize,
          fontWeight: 400,
          color: MARKDOWN_STYLE.text
        });
        const itemTop = y;
        for (const line of wrapped) {
          addMarkdownWrappedLine(layout, line, textX, y + lineHeight / 2, textWidth);
          y += lineHeight;
        }
        const markerText =
          item.task !== null
            ? item.task
              ? '☑'
              : '☐'
            : item.ordered
              ? `${item.number}.`
              : ['•', '◦', '▪', '▫'][depth] || '•';
        addMarkdownMarker(layout, {
          text: markerText,
          x: contentX + indent,
          y: itemTop + lineHeight / 2,
          fontSize,
          fontWeight: item.ordered ? 600 : 400,
          fill: item.task !== null ? MARKDOWN_STYLE.accent : MARKDOWN_STYLE.muted
        });
      }
      continue;
    }

    if (block.type === 'quote') {
      const fontSize = MARKDOWN_STYLE.baseFontSize;
      const lineHeight = fontSize * 1.65;
      const quoteX = contentX + 14;
      const quoteWidth = Math.max(40, contentWidth - 14);
      const top = y;
      let quoteY = y + 2;
      for (const lineRuns of block.lines) {
        const wrapped = wrapMarkdownRuns(lineRuns, quoteWidth, {
          fontSize,
          fontWeight: 400,
          color: MARKDOWN_STYLE.quoteText
        });
        for (const line of wrapped) {
          addMarkdownWrappedLine(layout, line, quoteX, quoteY + lineHeight / 2, quoteWidth);
          quoteY += lineHeight;
        }
      }
      const height = quoteY - top + 2;
      layout.decorations.push({
        kind: 'rect',
        x: contentX,
        y: top,
        w: 3,
        h: height,
        fill: MARKDOWN_STYLE.quoteBar,
        rx: 2
      });
      y = top + height;
      continue;
    }

    if (block.type === 'code') {
      const fontSize = 13;
      const lineHeight = fontSize * 1.55;
      const paddingX = 12;
      const paddingY = 10;
      const visualLines = [];
      for (const sourceLine of block.lines) {
        for (const part of wrapMarkdownCodeLine(sourceLine, Math.max(40, contentWidth - paddingX * 2), fontSize)) {
          visualLines.push(part);
        }
      }
      if (!visualLines.length) visualLines.push('');
      const height = paddingY * 2 + visualLines.length * lineHeight;
      layout.decorations.push({
        kind: 'rect',
        x: contentX,
        y,
        w: contentWidth,
        h: height,
        fill: MARKDOWN_STYLE.codeBackground,
        stroke: MARKDOWN_STYLE.codeBorder,
        strokeWidth: 1,
        rx: 8
      });
      const ctx = getMeasureContext();
      for (let index = 0; index < visualLines.length; index += 1) {
        const text = visualLines[index];
        const style = {
          fontSize,
          fontWeight: 400,
          italic: false,
          code: true,
          link: '',
          strike: false,
          underline: false,
          image: false,
          color: MARKDOWN_STYLE.codeText
        };
        layout.lines.push({
          y: y + paddingY + lineHeight / 2 + index * lineHeight,
          segments: text
            ? [
                {
                  ...style,
                  text,
                  width: measureMarkdownText(text, style, ctx),
                  x: contentX + paddingX,
                  y: y + paddingY + lineHeight / 2 + index * lineHeight
                }
              ]
            : []
        });
      }
      y += height;
      continue;
    }

    if (block.type === 'table') {
      const columns = Math.max(1, block.header.length);
      const cellWidth = contentWidth / columns;
      const fontSize = 14;
      const lineHeight = fontSize * 1.5;
      const paddingX = 8;
      const paddingY = 6;
      const rows = [
        { header: true, cells: block.header },
        ...block.rows.map((cells) => ({ header: false, cells }))
      ];
      const rowLayouts = [];

      for (const row of rows) {
        const cells = [];
        let lineCount = 1;
        for (let column = 0; column < columns; column += 1) {
          const runs = row.cells[column] || [];
          const wrapped = wrapMarkdownRuns(runs, Math.max(8, cellWidth - paddingX * 2), {
            fontSize,
            fontWeight: row.header ? 600 : 400,
            color: MARKDOWN_STYLE.text
          });
          lineCount = Math.max(lineCount, wrapped.length);
          cells.push(wrapped);
        }
        rowLayouts.push({
          header: row.header,
          cells,
          height: lineCount * lineHeight + paddingY * 2
        });
      }

      const tableTop = y;
      const tableHeight = rowLayouts.reduce((sum, row) => sum + row.height, 0);
      const firstRowHeight = rowLayouts[0]?.height || 0;
      const radius = Math.min(8, contentWidth / 2, firstRowHeight / 2);
      const headerPath = `M ${contentX} ${tableTop + firstRowHeight} V ${tableTop + radius} Q ${contentX} ${tableTop} ${contentX + radius} ${tableTop} H ${contentX + contentWidth - radius} Q ${contentX + contentWidth} ${tableTop} ${contentX + contentWidth} ${tableTop + radius} V ${tableTop + firstRowHeight} Z`;
      layout.decorations.push({
        kind: 'path',
        d: headerPath,
        fill: MARKDOWN_STYLE.tableHeaderBackground
      });

      let rowTop = tableTop;
      for (let rowIndex = 0; rowIndex < rowLayouts.length; rowIndex += 1) {
        const row = rowLayouts[rowIndex];
        for (let column = 0; column < columns; column += 1) {
          const wrapped = row.cells[column];
          let cellY = rowTop + paddingY;
          for (const line of wrapped) {
            addMarkdownWrappedLine(
              layout,
              line,
              contentX + column * cellWidth + paddingX,
              cellY + lineHeight / 2,
              Math.max(8, cellWidth - paddingX * 2),
              block.align[column] || 'left'
            );
            cellY += lineHeight;
          }
        }
        rowTop += row.height;
      }

      layout.decorations.push({
        kind: 'rect',
        x: contentX,
        y: tableTop,
        w: contentWidth,
        h: tableHeight,
        fill: 'none',
        stroke: MARKDOWN_STYLE.tableBorder,
        strokeWidth: 1,
        rx: 8
      });

      for (let column = 1; column < columns; column += 1) {
        const x = contentX + column * cellWidth;
        layout.decorations.push({
          kind: 'line',
          x1: x,
          y1: tableTop,
          x2: x,
          y2: tableTop + tableHeight,
          stroke: MARKDOWN_STYLE.tableBorder,
          strokeWidth: 1
        });
      }

      let dividerY = tableTop;
      for (let rowIndex = 0; rowIndex < rowLayouts.length - 1; rowIndex += 1) {
        dividerY += rowLayouts[rowIndex].height;
        layout.decorations.push({
          kind: 'line',
          x1: contentX,
          y1: dividerY,
          x2: contentX + contentWidth,
          y2: dividerY,
          stroke: MARKDOWN_STYLE.tableBorder,
          strokeWidth: 1
        });
      }

      y = tableTop + tableHeight;
      continue;
    }

    if (block.type === 'hr') {
      layout.decorations.push({
        kind: 'line',
        x1: contentX,
        y1: y + 0.5,
        x2: contentX + contentWidth,
        y2: y + 0.5,
        stroke: MARKDOWN_STYLE.rule,
        strokeWidth: 1
      });
      y += 1;
    }
  }

  return {
    ...layout,
    height: Math.max(contentTop + MARKDOWN_STYLE.paddingBottom, Math.ceil(y + MARKDOWN_STYLE.paddingBottom)),
    width
  };
}

function getMarkdownLayout(element) {
  const source = typeof element.source === 'string' ? element.source : '';
  const width = Math.max(MARKDOWN_MIN_WIDTH, Number(element.w) || MARKDOWN_DEFAULT_WIDTH);
  const key = `${width}\u0000${source}`;
  const cached = markdownLayoutCache.get(element);
  if (cached && cached.key === key) return cached.layout;
  const layout = buildMarkdownLayout(source, width);
  markdownLayoutCache.set(element, { key, layout });
  return layout;
}

function syncMarkdownElement(element) {
  element.h = getMarkdownLayout(element).height;
  return element;
}
