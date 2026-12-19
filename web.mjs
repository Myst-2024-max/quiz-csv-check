import { validateQuizCsv, MAX_BYTES } from './validator.mjs';

const form = document.querySelector('#checker');
const fileInput = document.querySelector('#file');
const status = document.querySelector('#status');
const errors = document.querySelector('#errors');

let generation = 0;
function clear() {
  generation++;
  status.textContent = '';
  errors.replaceChildren();
  errors.hidden = true;
}
fileInput.addEventListener('change', clear);
form.addEventListener('submit', async event => {
  event.preventDefault();
  clear();
  const current = generation;
  const file = fileInput.files[0];
  if (!file) return;
  if (file.size > MAX_BYTES) {
    status.textContent = 'Use a CSV file no larger than 1 MiB.';
    return;
  }
  status.textContent = 'Checking…';
  try {
    const result = validateQuizCsv(new Uint8Array(await file.arrayBuffer()));
    if (current !== generation) return;
    if (result.valid) {
      status.textContent = 'Ready to import: ' + result.questionCount + ' question(s) passed these checks.';
      return;
    }
    const first = result.errors.slice(0, 100);
    status.textContent = result.errors.length + ' issue(s) found. Showing ' + first.length + '.';
    for (const issue of first) {
      const li = document.createElement('li');
      li.textContent = 'Line ' + issue.line + (issue.column ? ', ' + issue.column : '') + ': ' + issue.message;
      errors.append(li);
    }
    errors.hidden = false;
  } catch {
    if (generation === current) status.textContent = 'This file could not be read. Choose it again or use the CLI.';
  }
});
