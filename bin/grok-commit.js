#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { askGrok, DEFAULT_MODEL } from '../src/grok.js';
import { buildPrompt, cleanMessage, isConventional, parseArgs, prepareDiff } from '../src/commit.js';

const HELP = `grok-commit: Conventional Commit messages from your staged changes, written by Grok.

Usage:
  git add <files>
  grok-commit [options]

Options:
  -c, --commit         Create the commit with the generated message
  -s, --short          Subject line only (no body)
  -l, --lang <name>    Language of the message (default: English)
  -t, --type <type>    Force a commit type (feat, fix, docs, refactor, ...)
  -m, --model <id>     Grok model (default: $GROK_MODEL or ${DEFAULT_MODEL})
      --max-chars <n>  Max diff characters sent to Grok (default: 30000)
  -v, --version        Print version
  -h, --help           Show this help

Environment:
  XAI_API_KEY          Your xAI API key (required)
`;

const git = (args, input) =>
  execFileSync('git', args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] });

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) return void process.stdout.write(HELP);
  if (opts.version) {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    return void console.log(pkg.version);
  }

  try {
    git(['rev-parse', '--is-inside-work-tree']);
  } catch {
    throw new Error('Not inside a git repository.');
  }

  const rawDiff = git(['diff', '--staged', '--no-color', '--no-ext-diff']);
  if (!rawDiff.trim()) throw new Error('No staged changes. Stage files first with: git add <files>');

  const stat = git(['diff', '--staged', '--stat', '--no-color']).trim();
  let recent = '';
  try {
    recent = git(['log', '-n', '5', '--pretty=format:%s']).trim();
  } catch {
    // New repository with no commits yet.
  }

  const { system, prompt } = buildPrompt({
    diff: prepareDiff(rawDiff, opts.maxChars),
    stat,
    lang: opts.lang,
    type: opts.type,
    short: opts.short,
    recent,
  });

  process.stderr.write('✨ Asking Grok for a commit message...\n');
  const message = cleanMessage(await askGrok({ prompt, system, ...(opts.model ? { model: opts.model } : {}) }));
  if (!isConventional(message)) process.stderr.write('⚠️  The message does not look like a Conventional Commit; please review it.\n');

  if (opts.commit) {
    process.stdout.write(git(['commit', '-F', '-'], message));
  } else {
    process.stdout.write(`${message}\n`);
    process.stderr.write('\nRun with --commit to commit, or: git commit -m "$(grok-commit)"\n');
  }
}

main().catch((err) => {
  process.stderr.write(`grok-commit: ${err.message}\n`);
  process.exitCode = 1;
});
