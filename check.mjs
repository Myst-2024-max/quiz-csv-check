import { open } from 'node:fs/promises';
import { validateQuizCsv, MAX_BYTES } from './validator.mjs';

const args = process.argv.slice(2);
const json = args[0] === '--json';
const paths = json ? args.slice(1) : args;
if (args.includes('--help') || paths.length !== 1 || paths[0].startsWith('--')) {
  console.error('Usage: node check.mjs [--json] quiz.csv');
  process.exitCode = args.includes('--help') ? 0 : 2;
} else {
  let file;
  try {
    file = await open(paths[0], 'r');
    if (!(await file.stat()).isFile()) throw new Error('Choose a regular file.');
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let total = 0;
    while (total < buffer.length) {
      const { bytesRead } = await file.read(buffer, total, buffer.length - total, total);
      if (!bytesRead) break;
      total += bytesRead;
    }
    const result = validateQuizCsv(buffer.subarray(0, total));
    if (json) console.log(JSON.stringify(result, null, 2));
    else if (result.valid) console.log('OK: ' + result.questionCount + ' question(s).');
    else for (const e of result.errors) console.error('Line ' + e.line + (e.column ? ', ' + e.column : '') + ': ' + e.message);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) { console.error(error.message); process.exitCode = 2; }
  finally { if (file) await file.close(); }
}
