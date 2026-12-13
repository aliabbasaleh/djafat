#!/usr/bin/env node
// Structural validation of the GitHub Copilot harness (docs/pipeline/copilot-integration.md):
// every `.github/instructions/*.instructions.md` and `.github/prompts/*.prompt.md`
// has the front-matter its format requires, and every relative link from a
// prompt file to a Claude Code skill (`.claude/skills/<name>/SKILL.md`)
// actually resolves. This is the same class of check as `check-specs.mjs`
// (broken references, missing required fields) applied to the Copilot files
// themselves — it does not replace check-specs.mjs and does not duplicate it.
//
//   node scripts/pipeline/check-copilot-harness.mjs
//   node scripts/pipeline/check-copilot-harness.mjs --root <dir>   # fixtures
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { isMainModule, parseArgs, parseFrontMatter, read, Report, walk } from './lib/common.mjs';

const SKILL_LINK = /\[[^\]]*\]\((\.\.\/\.\.\/\.claude\/skills\/[^)]+)\)/g;

/** @param {{ root: string }} opts */
export function checkCopilotHarness({ root }) {
  const report = new Report('check-copilot-harness');

  const repoInstructions = join(root, '.github/copilot-instructions.md');
  if (!existsSync(repoInstructions)) {
    report.error(
      '.github/copilot-instructions.md',
      'missing — the repository-wide Copilot instructions file is required by the harness',
    );
  }

  const instructionsDir = join(root, '.github/instructions');
  for (const file of walk(instructionsDir, (f) => f.endsWith('.instructions.md'))) {
    const rel = file.slice(root.length + 1).replace(/\\/g, '/');
    const { data } = parseFrontMatter(read(file));
    if (!data) {
      report.error(rel, 'missing front matter — an .instructions.md file needs `applyTo`');
      continue;
    }
    if (!data.applyTo) {
      report.error(rel, 'front matter has no `applyTo` — Copilot would never scope this file');
    }
    if (!data.description) {
      report.warn(rel, 'front matter has no `description`');
    }
  }

  const promptsDir = join(root, '.github/prompts');
  for (const file of walk(promptsDir, (f) => f.endsWith('.prompt.md'))) {
    const rel = file.slice(root.length + 1).replace(/\\/g, '/');
    const text = read(file);
    const { data, body } = parseFrontMatter(text);
    if (!data) {
      report.error(rel, 'missing front matter — a .prompt.md file needs at least `description`');
      continue;
    }
    if (!data.description) {
      report.warn(rel, 'front matter has no `description`');
    }
    let match;
    SKILL_LINK.lastIndex = 0;
    while ((match = SKILL_LINK.exec(body))) {
      const target = resolve(dirname(file), match[1]);
      if (!existsSync(target)) {
        report.error(
          rel,
          `broken reference to ${match[1]} — the skill file it points to does not exist`,
        );
      }
    }
  }

  const agentsDir = join(root, '.github/agents');
  for (const file of walk(agentsDir, (f) => f.endsWith('.agent.md'))) {
    const rel = file.slice(root.length + 1).replace(/\\/g, '/');
    const { data } = parseFrontMatter(read(file));
    if (!data) {
      report.error(rel, 'missing front matter — an .agent.md file needs `name` and `description`');
      continue;
    }
    if (!data.name) report.error(rel, 'front matter has no `name`');
    if (!data.description) report.warn(rel, 'front matter has no `description`');
  }

  return report;
}

if (isMainModule(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2), { root: process.cwd() });
  const report = checkCopilotHarness({ root: resolve(args.root) });
  report.print({ json: args.json });
  process.exit(report.exitCode);
}
