/**
 * Turns the candidate's free text into a small, safe tree that templates draw.
 * Never produces HTML, so nothing typed can be injected anywhere.
 *
 *   - item / • item / * item   → bullet list
 *   blank line                 → new paragraph
 *   **bold**  _italic_         → emphasis
 *   https://…, www.…, you@example.com → links
 */

export type Run = { text: string; bold?: boolean; italic?: boolean; link?: string };
export type Block = { type: "paragraph"; runs: Run[] } | { type: "list"; items: Run[][] };

const BULLET = /^\s*(?:[-•–]|\*(?!\*))(?:\s+(.*))?$/;

export function parseRichText(text: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let items: string[] = [];

  const flushPara = () => {
    if (para.length) blocks.push({ type: "paragraph", runs: parseInline(para.join("\n")) });
    para = [];
  };
  const flushList = () => {
    if (items.length) blocks.push({ type: "list", items: items.map(parseInline) });
    items = [];
  };

  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    const m = BULLET.exec(line);
    if (m) {
      flushPara();
      if (m[1]?.trim()) items.push(m[1].trim());
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return blocks;
}

// One pass over the text; the first alternative that matches at a position wins.
const INLINE =
  /\*\*(.+?)\*\*|(?<![\p{L}\p{N}_])_(?!\s)(.+?)(?<!\s)_(?![\p{L}\p{N}_])|(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+)|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/gu;

export function parseInline(text: string): Run[] {
  const runs: Run[] = [];
  let last = 0;
  const push = (r: Run) => {
    if (!r.text) return;
    const prev = runs[runs.length - 1];
    if (prev && !prev.bold && !prev.italic && !prev.link && !r.bold && !r.italic && !r.link) {
      prev.text += r.text;
    } else runs.push(r);
  };
  for (const m of text.matchAll(INLINE)) {
    const start = m.index ?? 0;
    let matched = m[0];
    let trailing = "";
    if (m[3] !== undefined || m[4] !== undefined) {
      // Leave sentence punctuation outside the link.
      const t = /[.,;:!?)\]'"]+$/.exec(matched);
      if (t) {
        trailing = t[0];
        matched = matched.slice(0, -trailing.length);
      }
    }
    push({ text: text.slice(last, start) });
    if (m[1] !== undefined) push({ text: m[1], bold: true });
    else if (m[2] !== undefined) push({ text: m[2], italic: true });
    else if (m[3] !== undefined)
      push({ text: matched, link: matched.startsWith("www.") ? `https://${matched}` : matched });
    else push({ text: matched, link: `mailto:${matched}` });
    push({ text: trailing });
    last = start + m[0].length;
  }
  push({ text: text.slice(last) });
  return runs;
}

/** A textarea where one line = one bullet → clean list (markers stripped, empties dropped). */
export function linesToList(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => {
      const m = BULLET.exec(l);
      return (m ? (m[1] ?? "") : l).trim();
    })
    .filter(Boolean);
}

export function listToLines(items: string[]): string {
  return items.join("\n");
}

/** Plain text of runs (for checks and tests). */
export function runsText(runs: Run[]): string {
  return runs.map((r) => r.text).join("");
}
