# Quiz CSV Check

A spreadsheet can look fine until a quiz import fails halfway through. Quiz CSV Check tells you which line to fix before you import.

It runs locally, has no dependencies, and does not upload files. It checks a four-option multiple-choice template. It does not upload quizzes to a classroom tool or grade answers.

## Use it

**[Open the browser demo](https://myst-2024-max.github.io/quiz-csv-check/)**. No install or account required.

1. Download the [template](examples/template.csv). Edit it in Excel or Google Sheets, then export a comma-separated UTF-8 CSV.
2. With Node.js 20 or later, clone this repository and run:

```sh
node check.mjs path/to/quiz.csv
node check.mjs --json path/to/quiz.csv
```

For the teacher-facing browser view, run `python3 -m http.server --bind 127.0.0.1 8080` from the repository, then open `http://127.0.0.1:8080`. This serves the files locally; CSV contents are read and checked in the browser, not uploaded. The same static files can be hosted as a website without a backend.

## What it checks

- All six template headers exactly once, in any order.
- A question and options A and B on every data row. Options C and D may be blank.
- One correct answer letter, A through D (case-insensitive), pointing to a filled option.
- Duplicate answer choices, wrong cell counts, malformed quotes, invalid UTF-8, and files over 1 MiB.
- UTF-8 BOMs, quoted commas, doubled quotes, and multiline cells are supported. Blank physical lines are ignored. A data error reports the physical line where that record begins.

The CLI exits with status 0 for a valid file, 1 for CSV or validation errors, and 2 for usage or file-read errors. JSON output contains `valid`, `questionCount`, and `errors` (line, column, code, message). It never echoes quiz contents in validation errors. Structural CSV errors stop parsing at the first error.

## Contributing

Run `npm test`. No install needed. For a bug, include a tiny fictional CSV and the result you expected. Please do not post student data or unpublished exam questions.

For an importer adapter, include a sample export and document transformations instead of weakening this template's checks. This is an early release; real-world feedback is welcome.

[MIT license](LICENSE)
