export const TEXT_PAGE_MAX_CHARS = 2048;
export const TEXT_PAGE_MAX_PAGES = 64;
export const TEXT_PAGE_FONT_SIZES = Object.freeze([10, 12, 16]);

const fail = code => Object.assign(new Error(code), {code});
const segmenter = typeof Intl?.Segmenter === 'function' ? new Intl.Segmenter(undefined, {granularity: 'grapheme'}) : null;
const graphemes = text => segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);

// Measure against the same canvas font that draws the page. Explicit line
// breaks survive; only whitespace at a soft wrap is discarded. Long words
// break between graphemes, never in the middle of a surrogate pair.
function wrapLine(context, paragraph, width) {
  if (!paragraph) return [''];
  let rest = graphemes(paragraph);
  const lines = [];
  while (rest.length) {
    let fit = 0, lastSpace = -1, candidate = '';
    while (fit < rest.length) {
      const next = candidate + rest[fit];
      if (context.measureText(next).width > width) break;
      candidate = next;
      if (/\s/u.test(rest[fit])) lastSpace = fit;
      ++fit;
    }
    if (!fit) throw fail('TEXT_PAGE_GLYPH');
    if (fit === rest.length) { lines.push(candidate.trimEnd()); break; }
    const split = /\s/u.test(rest[fit]) ? fit : lastSpace > 0 ? lastSpace : fit;
    lines.push(rest.slice(0, split).join('').trimEnd());
    rest = rest.slice(split);
    while (rest.length && /\s/u.test(rest[0])) rest.shift();
  }
  return lines;
}

export function layoutTextPages(context, value, {fontSize = 12} = {}) {
  if (!context) return null;
  if (typeof value !== 'string' || value.length > TEXT_PAGE_MAX_CHARS) throw fail('TEXT_PAGE_LENGTH');
  if (!TEXT_PAGE_FONT_SIZES.includes(fontSize)) throw fail('TEXT_PAGE_FONT');
  const text = value.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '');
  if (!text.trim()) return null;
  const font = `${fontSize}px monospace`, lineHeight = fontSize + 2, inset = 4;
  const width = 128 - inset * 2, linesPerPage = Math.floor((64 - inset * 2) / lineHeight);
  context.font = font;
  const lines = [];
  for (const paragraph of text.split('\n')) {
    lines.push(...wrapLine(context, paragraph, width));
    if (lines.length > TEXT_PAGE_MAX_PAGES * linesPerPage) throw fail('TEXT_PAGE_COUNT');
  }
  const pages = [];
  for (let at = 0; at < lines.length; at += linesPerPage) pages.push(Object.freeze(lines.slice(at, at + linesPerPage)));
  return Object.freeze({text, pages: Object.freeze(pages), font, fontSize, lineHeight, linesPerPage, inset, width});
}

export function drawTextPage(context, layout, page = 0) {
  context.fillStyle = '#000';
  context.fillRect(0, 0, 128, 64);
  if (!layout) return;
  if (!Number.isInteger(page) || page < 0 || page >= layout.pages.length) throw fail('TEXT_PAGE_INDEX');
  context.font = layout.font;
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillStyle = '#fff';
  layout.pages[page].forEach((line, index) => context.fillText(line, layout.inset, layout.inset + index * layout.lineHeight));
}

export function textPageAt(pageCount, seconds, secondsPerPage = 3, startPage = 0) {
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > TEXT_PAGE_MAX_PAGES ||
      !Number.isInteger(startPage) || startPage < 0 || startPage >= pageCount ||
      !Number.isFinite(seconds) || !Number.isInteger(secondsPerPage) || secondsPerPage < 1 || secondsPerPage > 30) throw fail('TEXT_PAGE_TIMING');
  return (startPage + Math.floor(Math.max(0, seconds) / secondsPerPage)) % pageCount;
}
