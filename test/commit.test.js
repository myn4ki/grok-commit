import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, cleanMessage, isConventional, parseArgs, prepareDiff } from '../src/commit.js';

test('parseArgs reads flags and values', () => {
  const o = parseArgs(['-c', '--lang', 'Vietnamese', '-t', 'fix', '--short']);
  assert.equal(o.commit, true);
  assert.equal(o.lang, 'Vietnamese');
  assert.equal(o.type, 'fix');
  assert.equal(o.short, true);
});

test('parseArgs rejects unknown options and invalid types', () => {
  assert.throws(() => parseArgs(['--nope']), /Unknown option/);
  assert.throws(() => parseArgs(['-t', 'feature']), /--type must be one of/);
  assert.throws(() => parseArgs(['--lang']), /Missing value/);
});

test('prepareDiff drops lock files and truncates', () => {
  const diff =
    'diff --git a/src/a.js b/src/a.js\n+code\n' +
    'diff --git a/package-lock.json b/package-lock.json\n+lock\n' +
    'diff --git a/web/app.min.js b/web/app.min.js\n+min\n';
  const out = prepareDiff(diff);
  assert.match(out, /src\/a\.js/);
  assert.doesNotMatch(out, /package-lock/);
  assert.doesNotMatch(out, /app\.min\.js/);
  assert.match(prepareDiff(`diff --git a/x b/x\n${'+y\n'.repeat(100)}`, 50), /truncated/);
});

test('buildPrompt carries language, type and recent history', () => {
  const { system, prompt } = buildPrompt({ diff: '+x', lang: 'Japanese', type: 'docs', recent: 'feat: a', short: true });
  assert.match(system, /Japanese/);
  assert.match(system, /ONLY the subject line/);
  assert.match(prompt, /must be "docs"/);
  assert.match(prompt, /feat: a/);
});

test('cleanMessage strips fences and quotes', () => {
  assert.equal(cleanMessage('```\nfeat: add x\n```'), 'feat: add x');
  assert.equal(cleanMessage('"fix(api): handle null"'), 'fix(api): handle null');
  assert.equal(cleanMessage('feat: a\n\n\n\n- b'), 'feat: a\n\n- b');
});

test('isConventional validates the subject line', () => {
  assert.ok(isConventional('feat(cli): add --short flag'));
  assert.ok(isConventional('fix!: drop node 18'));
  assert.ok(!isConventional('Added stuff'));
  assert.ok(!isConventional('feature: nope'));
});
