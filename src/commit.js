// Pure helpers for grok-commit: argument parsing, diff preparation, prompt and output cleanup.

export const COMMIT_TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];

const NOISE = [/(^|\/)package-lock\.json$/, /(^|\/)yarn\.lock$/, /(^|\/)pnpm-lock\.yaml$/, /\.min\.(js|css)$/, /\.map$/];

export function parseArgs(argv) {
  const opts = { commit: false, short: false, lang: 'English', type: '', model: '', maxChars: 30000, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`Missing value for ${a}`);
      return v;
    };
    switch (a) {
      case '-c': case '--commit': opts.commit = true; break;
      case '-s': case '--short': opts.short = true; break;
      case '-l': case '--lang': opts.lang = next(); break;
      case '-t': case '--type': opts.type = next(); break;
      case '-m': case '--model': opts.model = next(); break;
      case '--max-chars': opts.maxChars = Number.parseInt(next(), 10) || opts.maxChars; break;
      case '-h': case '--help': opts.help = true; break;
      case '-v': case '--version': opts.version = true; break;
      default: throw new Error(`Unknown option: ${a}`);
    }
  }
  if (opts.type && !COMMIT_TYPES.includes(opts.type)) {
    throw new Error(`--type must be one of: ${COMMIT_TYPES.join(', ')}`);
  }
  return opts;
}

/** Remove lock files and generated assets, then cap size. */
export function prepareDiff(diff, maxChars = 30000) {
  const files = diff.split(/^(?=diff --git )/m).filter((f) => f.startsWith('diff --git '));
  const kept = files.filter((f) => {
    const m = f.match(/^diff --git a\/.+? b\/(.+)$/m);
    return !(m && NOISE.some((re) => re.test(m[1])));
  });
  let out = kept.join('');
  if (out.length > maxChars) out = `${out.slice(0, maxChars)}\n[... diff truncated ...]`;
  return out;
}

export function buildPrompt({ diff, stat = '', lang = 'English', type = '', short = false, recent = '' }) {
  const system = [
    'You are Grok, writing git commit messages that follow the Conventional Commits 1.0.0 specification.',
    'Format: <type>(<optional scope>): <subject>',
    `Allowed types: ${COMMIT_TYPES.join(', ')}.`,
    'Subject: imperative mood, no trailing period, at most 72 characters.',
    short
      ? 'Output ONLY the subject line.'
      : 'If the change is non-trivial, add a blank line and a short body of bullet points explaining what changed and why.',
    'Use "!" after the type or a "BREAKING CHANGE:" footer only for real breaking changes.',
    `Write the subject and body in ${lang}; keep the type and scope in English.`,
    'Output the commit message only: no code fences, no quotes, no commentary.',
  ].join('\n');

  const prompt = [
    type ? `The commit type must be "${type}".` : '',
    recent ? `Recent commit messages in this repository (match their style):\n${recent}` : '',
    stat ? `Changed files:\n${stat}` : '',
    `Staged diff:\n${diff}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { system, prompt };
}

/** Strip fences, quotes and stray whitespace the model may add. */
export function cleanMessage(text) {
  let msg = String(text).trim();
  msg = msg.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/, '').trim();
  if ((msg.startsWith('"') && msg.endsWith('"')) || (msg.startsWith("'") && msg.endsWith("'"))) {
    msg = msg.slice(1, -1).trim();
  }
  return msg.replace(/\n{3,}/g, '\n\n');
}

export function isConventional(message) {
  const subject = message.split('\n')[0];
  return new RegExp(`^(${COMMIT_TYPES.join('|')})(\\([^)]+\\))?!?: \\S`).test(subject);
}
