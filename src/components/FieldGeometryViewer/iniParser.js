/*
 * Reads a TipTop .ini parameter file the way TipTop does:
 *   - configparser: [sections], "key = value" or "key: value", full-line comments
 *     starting with # or ;, indented continuation lines, case-sensitive keys
 *     (TipTop sets optionxform = str);
 *   - each value is then read as a Python literal (ast.literal_eval): numbers
 *     (including 90e3), strings, lists/tuples, True/False/None.
 * A value that is not a Python literal is kept as a raw string, like TipTop does.
 */

export function parseIniText(text) {
  const sections = {};
  let current = null;
  let lastKey = null;
  const lines = String(text).split(/\r?\n/);
  for (const line of lines) {
    if (/^\s*[#;]/.test(line)) continue; // full-line comment
    if (line.trim() === '') { lastKey = null; continue; }
    const sec = line.match(/^\s*\[([^\]]+)\]\s*$/);
    if (sec) {
      current = sec[1].trim();
      sections[current] = sections[current] || {};
      lastKey = null;
      continue;
    }
    if (/^\s/.test(line) && current && lastKey) {
      sections[current][lastKey] += '\n' + line.trim(); // continuation line
      continue;
    }
    const kv = line.match(/^([^=:]+?)\s*[=:]\s*(.*)$/);
    if (kv && current) {
      lastKey = kv[1].trim();
      sections[current][lastKey] = kv[2];
    }
  }
  const parsed = {};
  for (const [s, kvs] of Object.entries(sections)) {
    parsed[s] = {};
    for (const [k, raw] of Object.entries(kvs)) parsed[s][k] = parsePythonLiteral(raw);
  }
  return parsed;
}

// Python literal reader (subset used in TipTop files). Returns the raw string if
// the value is not a literal, e.g. "np.pi/4".
export function parsePythonLiteral(raw) {
  const src = stripTrailingComment(String(raw)).trim();
  let i = 0;
  const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const fail = () => { throw new Error('not a literal'); };

  function value() {
    ws();
    const c = src[i];
    if (c === '[' || c === '(') return seq(c === '[' ? ']' : ')');
    if (c === "'" || c === '"') return str(c);
    const num = src.slice(i).match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (num) { i += num[0].length; return Number(num[0]); }
    for (const [word, v] of [['True', true], ['False', false], ['None', null]]) {
      if (src.startsWith(word, i) && !/[\w.]/.test(src[i + word.length] || '')) { i += word.length; return v; }
    }
    return fail();
  }
  function seq(close) {
    i++; const out = [];
    ws();
    if (src[i] === close) { i++; return out; }
    for (;;) {
      out.push(value()); ws();
      if (src[i] === ',') { i++; ws(); if (src[i] === close) { i++; return out; } continue; }
      if (src[i] === close) { i++; return out; }
      return fail();
    }
  }
  function str(q) {
    i++; let out = '';
    while (i < src.length && src[i] !== q) { out += src[i] === '\\' ? src[++i] : src[i]; i++; }
    if (src[i] !== q) fail();
    i++; return out;
  }
  try {
    const v = value(); ws();
    if (i !== src.length) fail();
    return v;
  } catch (e) {
    return src;
  }
}

// configparser keeps inline comments in the value; Python then ignores "# ..."
// outside quotes. We drop it the same way.
function stripTrailingComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; }
    else if (c === "'" || c === '"') q = c;
    else if (c === '#') return s.slice(0, i);
  }
  return s;
}

// A numeric list from a parsed value: [1, 2] -> [1, 2]; 3 -> [3]; otherwise null.
export function numList(v) {
  if (typeof v === 'number') return [v];
  if (Array.isArray(v) && v.every((x) => typeof x === 'number')) return v;
  return null;
}
