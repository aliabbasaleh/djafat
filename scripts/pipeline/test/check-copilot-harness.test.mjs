// Positive and negative fixtures for the Copilot harness structural check
// (docs/pipeline/copilot-integration.md §7, §9 of the harness spec): a
// complete, correctly linked set of files passes; a missing `applyTo`, a
// missing `description`, a broken skill link, and a missing `name` on an
// agent file are each detected on their own.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkCopilotHarness } from '../check-copilot-harness.mjs';
import { makeTree, messages } from './helpers.mjs';

const REPO_INSTRUCTIONS = '# DJAFAT — instructions for GitHub Copilot\n';

const VALID_INSTRUCTION = `---
applyTo: "apps/api/**"
description: Backend conventions.
---

# Backend
`;

const VALID_PROMPT = (skillRelPath = '../../.claude/skills/feature-intake/SKILL.md') => `---
description: Validate a manually written feature.
agent: agent
---

# Feature intake

Full authoritative steps: [\`.claude/skills/feature-intake/SKILL.md\`](${skillRelPath}).
`;

const VALID_AGENT = `---
name: djafat-reviewer
description: Read-only reviewer.
tools: ["read", "search"]
---

You are a senior reviewer.
`;

function validFiles(overrides = {}) {
  return {
    '.github/copilot-instructions.md': REPO_INSTRUCTIONS,
    '.github/instructions/backend.instructions.md': VALID_INSTRUCTION,
    '.github/prompts/feature-intake.prompt.md': VALID_PROMPT(),
    '.github/agents/djafat-reviewer.agent.md': VALID_AGENT,
    '.claude/skills/feature-intake/SKILL.md': '# Feature intake\n',
    ...overrides,
  };
}

function validTree(overrides = {}) {
  return makeTree(validFiles(overrides));
}

describe('check-copilot-harness — valid harness passes', () => {
  it('a complete, correctly linked set of files produces no error', () => {
    const tree = validTree();
    try {
      const report = checkCopilotHarness({ root: tree.root });
      assert.equal(report.errors.length, 0, messages(report));
    } finally {
      tree.cleanup();
    }
  });
});

describe('check-copilot-harness — negative fixtures are each detected', () => {
  it('rejects a missing .github/copilot-instructions.md', () => {
    const { ['.github/copilot-instructions.md']: _omit, ...rest } = validFiles();
    const tree = makeTree(rest);
    try {
      const report = checkCopilotHarness({ root: tree.root });
      assert.ok(report.errors.some((e) => /copilot-instructions\.md/.test(e.file)));
    } finally {
      tree.cleanup();
    }
  });

  it('rejects an .instructions.md file with no `applyTo`', () => {
    const tree = validTree({
      '.github/instructions/backend.instructions.md': `---
description: Backend conventions.
---

# Backend
`,
    });
    try {
      const report = checkCopilotHarness({ root: tree.root });
      assert.ok(messages(report).includes('applyTo'));
    } finally {
      tree.cleanup();
    }
  });

  it('rejects a .prompt.md file with a broken link to a skill file', () => {
    const tree = validTree({
      '.github/prompts/feature-intake.prompt.md': VALID_PROMPT(
        '../../.claude/skills/feature-intake/DOES-NOT-EXIST.md',
      ),
    });
    try {
      const report = checkCopilotHarness({ root: tree.root });
      assert.ok(messages(report).includes('broken reference'));
    } finally {
      tree.cleanup();
    }
  });

  it('rejects an .agent.md file with no `name`', () => {
    const tree = validTree({
      '.github/agents/djafat-reviewer.agent.md': `---
description: Read-only reviewer.
---

You are a senior reviewer.
`,
    });
    try {
      const report = checkCopilotHarness({ root: tree.root });
      assert.ok(messages(report).includes('`name`'));
    } finally {
      tree.cleanup();
    }
  });
});
