#!/usr/bin/env node
import { parseArgs, styleText } from 'node:util';
import { FICTIONAL_STUDENTS, formatSolution, solve, type Scenario } from '../src/index.ts';

const students: Record<string, Scenario> = FICTIONAL_STUDENTS;
const names = Object.keys(students);
const usage = `Usage: npm run options -- <student> [--all] [--json]

Students (all fictional):
${Object.entries(students).map(([id, s]) => `  ${id.padEnd(8)} ${s.student.name}: ${s.student.story}`).join('\n')}

  --all    print every ranked and removed option
  --json   print the full result as JSON`;

function main(): number {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { all: { type: 'boolean', default: false }, json: { type: 'boolean', default: false }, help: { type: 'boolean', short: 'h', default: false } },
  });
  const id = positionals[0]?.toLowerCase();
  if (values.help || id === undefined) {
    console.log(usage);
    return 0;
  }
  const scenario = Object.hasOwn(students, id) ? students[id] : undefined;
  if (!scenario) {
    console.error(`Unknown student "${id}". Try: ${names.join(', ')}.`);
    return 1;
  }
  const solution = solve(scenario);
  console.log(
    values.json
      ? JSON.stringify(solution, null, 2)
      : formatSolution(scenario, solution, {
          show: values.all ? Infinity : 6,
          strong: (text) => styleText('bold', text, { stream: process.stdout }),
        }),
  );
  return 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
