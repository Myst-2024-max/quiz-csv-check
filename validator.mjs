export const HEADERS = Object.freeze(['question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option']);
export const MAX_BYTES = 1024 * 1024;
const OPTIONS = ['A', 'B', 'C', 'D'];

function parse(text) {
  const rows = [];
  let cells = [], value = '', state = 0, line = 1, start = 1, started = false;
  function cell() { cells.push(value); state = 0; value = ''; }
  function row() {
    cell();
    if (started) rows.push({ line: start, cells });
    cells = []; started = false;
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      if (state === 2) value += '\n'; else row();
      line++;
      if (state !== 2) start = line;
    } else if (state === 2) {
      if (c === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') state = 3;
      else value += c;
    } else if (c === ',') {
      started = true; cell();
    } else if (c === '"' && state === 0) {
      started = true; state = 2;
    } else if (c === '"' || state === 3) {
      return { error: { line, column: null, code: 'bad_quote', message: 'Unexpected text or quote. Quote the entire cell and double quotes inside it.' } };
    } else {
      started = true; state = 1; value += c;
    }
  }
  if (state === 2) return { error: { line: start, column: null, code: 'unclosed_quote', message: 'Close the quoted cell before the end of the file.' } };
  if (started) row();
  return { rows };
}

export function validateQuizCsv(input) {
  const errors = [];
  let questionCount = 0;
  const add = (line, column, code, message) => errors.push({ line, column, code, message });
  const result = () => ({ valid: errors.length === 0, questionCount, errors });
  let text;
  if (typeof input === 'string') {
    if (input.length > MAX_BYTES || new TextEncoder().encode(input).length > MAX_BYTES) {
      add(1, null, 'too_large', 'Use a CSV file no larger than 1 MiB.');
      return result();
    }
    text = input;
  } else if (input instanceof Uint8Array) {
    if (input.byteLength > MAX_BYTES) {
      add(1, null, 'too_large', 'Use a CSV file no larger than 1 MiB.');
      return result();
    }
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(input); }
    catch { add(1, null, 'encoding', 'Save this file as UTF-8 CSV.'); return result(); }
  } else {
    throw new TypeError('Expected a string or Uint8Array');
  }
  const parsed = parse(text.replace(/^\uFEFF/, ''));
  if (parsed.error) { errors.push(parsed.error); return result(); }
  const [header, ...rows] = parsed.rows;
  if (!header) { add(1, null, 'missing_header', 'This file is empty. Start with the CSV template.'); return result(); }
  const names = header.cells.map(c => c.trim());
  if (names.length !== HEADERS.length || !HEADERS.every(h => names.includes(h))) {
    add(header.line, null, 'header', 'Use each template column exactly once: ' + HEADERS.join(', ') + '. Use commas as separators.');
    return result();
  }
  questionCount = rows.length;
  if (!rows.length) { add(header.line + 1, null, 'empty_quiz', 'Add at least one question below the header.'); return result(); }
  for (const { line, cells } of rows) {
    if (cells.length !== names.length) {
      add(line, null, 'field_count', 'Expected six cells; found ' + cells.length + '. Quote any cell containing commas.');
      continue;
    }
    const fields = Object.fromEntries(names.map((name, i) => [name, cells[i].trim()]));
    for (const column of ['question', 'option_a', 'option_b']) {
      if (!fields[column]) add(line, column, 'required', 'Fill in ' + column + '.');
    }
    const answer = fields.correct_option.toUpperCase();
    if (!OPTIONS.includes(answer)) add(line, 'correct_option', 'answer_letter', 'Use A, B, C, or D.');
    else if (!fields['option_' + answer.toLowerCase()]) add(line, 'correct_option', 'answer_empty', 'The selected answer points to an empty option.');
    const seen = new Set();
    for (const letter of OPTIONS) {
      const column = 'option_' + letter.toLowerCase();
      const normalized = fields[column].normalize('NFKC').replace(/\s+/gu, ' ').toLowerCase();
      if (!normalized) continue;
      if (seen.has(normalized)) add(line, column, 'duplicate_option', 'This option repeats another choice.');
      seen.add(normalized);
    }
  }
  return result();
}
