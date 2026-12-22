// Claude Code PreToolUse hook: lets the reviewer subagent (.claude/agents/reviewer.md) run only shell commands that
// read, such as git diff, git log, git show, and grep, so a review never changes the repo. Every other session and
// subagent passes through. It reads the command the way the shell would split it, and blocks anything it can't be
// sure only reads. It guards against mistakes, not a sandbox.
import { readFileSync } from "node:fs";

const BLOCK_TOOL_CALL = 2;
const REVIEWER = "reviewer";

const GIT_READS = [
  "diff",
  "log",
  "show",
  "status",
  "blame",
  "rev-parse",
  "merge-base",
  "ls-files",
  "ls-tree",
  "grep",
  "shortlog",
  "rev-list",
  "cat-file",
  "describe",
  "name-rev",
];
const GIT_BRANCH_LISTING =
  /^(--show-current|-a|--all|-r|--remotes|-vv?|--verbose|--list|-l|--(no-)?(contains|merged)=.+)$/;
const READ_COMMANDS = ["grep", "rg", "ls", "cat", "head", "tail", "wc", "find", "sort", "diff", "pwd", "cd", "echo"];

// Options that make a command write a file or run another program.
const UNSAFE_OPTIONS = {
  git: /^(--out|--ext|--open|-O)/,
  find: /^-(exec|execdir|ok|okdir|delete|fprint0?|fprintf|fls)$/,
  sort: /^(--o|--co|-[a-zA-Z]*o)/,
  rg: /^(--pre(=|$)|--hostname-bin)/,
};

const SPACE = /[ \t]+|\\\n/y;
const OPERATOR = /\|\||&&|\d*>&\d+|&?\d*>>?|<<?|[|;&\n()`]/y;
const WORD = /(?:[^\s'"\\|&;<>()`]|\\[\s\S]|'[^']*'|"(?:[^"\\]|\\[\s\S])*")+/y;
const WORD_PART = /'[^']*'|"(?:[^"\\]|\\[\s\S])*"|\\[\s\S]|[^'"\\]+/g;
const SEPARATORS = ["|", "||", "&&", ";", "&", "\n"];
const COPY_TO_STREAM = /^\d*>&\d+$/;
const REDIRECT = /^&?\d*>>?$/;

const { tool_name: toolName, tool_input: toolInput, agent_type: agentType } = JSON.parse(readFileSync(0, "utf8"));
if (agentType === REVIEWER && toolName === "Bash") {
  const reason = blockReason(toolInput.command ?? "");
  if (reason) {
    process.stderr.write(
      `Blocked: the reviewer only runs commands that read, so a review never changes the repo ` +
        `(scripts/claude-hooks/readonly-reviewer.mjs). This command ${reason}. ` +
        `You can run git ${GIT_READS.join(", ")}, git branch to list branches, and ${READ_COMMANDS.join(", ")}, ` +
        "joined with |, &&, ||, or ;. Redirects into files, $(...), backticks, and options that write a file or run " +
        "a program are blocked. Use Read, Grep, and Glob for files, and report what needs changing instead of " +
        "changing it.",
    );
    process.exit(BLOCK_TOOL_CALL);
  }
}

function blockReason(command) {
  const tokens = tokensOf(command);
  if (!tokens) return "has a quote that never closes";
  const hidden = tokens.find((token) => token.word !== undefined && hidesWhatRuns(token.word));
  if (hidden) return `has ${hidden.word}, which the shell turns into something else before it runs`;
  const { commands, operator } = commandsOf(tokens);
  if (operator) return `uses ${operator.trim()}`;
  const writer = commands.map((words) => words.map(unquote)).find((words) => !onlyReads(words));
  return writer ? `runs "${writer.join(" ")}", which isn't on the list` : null;
}

// Splits a command into words and operators, or returns null if a quote never closes.
function tokensOf(command) {
  const tokens = [];
  for (let at = 0; at < command.length;) {
    const space = matchAt(SPACE, command, at);
    const operator = space ? null : matchAt(OPERATOR, command, at);
    const word = space || operator ? null : matchAt(WORD, command, at);
    const text = space ?? operator ?? word;
    if (!text) return null;
    if (operator) tokens.push({ operator });
    if (word) tokens.push({ word });
    at += text.length;
  }
  return tokens;
}

function matchAt(pattern, text, at) {
  pattern.lastIndex = at;
  return pattern.exec(text)?.[0] ?? null;
}

// Groups the words into commands at |, &&, ||, ; and newlines. Copying one output stream to another and
// redirects to /dev/null write no file, so they're dropped. Any other operator is returned, to block.
function commandsOf(tokens) {
  const commands = [[]];
  for (let at = 0; at < tokens.length; at++) {
    const { word, operator } = tokens[at];
    if (word !== undefined) commands.at(-1).push(word);
    else if (SEPARATORS.includes(operator)) commands.push([]);
    else if (COPY_TO_STREAM.test(operator)) continue;
    else if (REDIRECT.test(operator) && tokens[at + 1]?.word === "/dev/null") at++;
    else return { operator };
  }
  return { commands: commands.filter((words) => words.length > 0) };
}

// $(...) and backticks inside double quotes run a command, $'...' decodes escapes, and {a,b} expands into
// several words, so the word this hook reads isn't the word that runs.
function hidesWhatRuns(word) {
  const parts = word.match(WORD_PART) ?? [];
  const runsInsideQuotes = parts.some((part) => part.startsWith('"') && /\$\(|`/.test(part));
  const expands = parts.some((part) => !/^['"\\]/.test(part) && /\{[^}]*(,|\.\.)/.test(part));
  return runsInsideQuotes || expands || /\$['"]/.test(word);
}

function unquote(word) {
  return (word.match(WORD_PART) ?? []).map(unquotePart).join("");
}

function unquotePart(part) {
  if (part.startsWith("'")) return part.slice(1, -1);
  if (part.startsWith('"'))
    return part
      .slice(1, -1)
      .replace(/\\\n/g, "")
      .replace(/\\([$`"\\])/g, "$1");
  if (part.startsWith("\\")) return part === "\\\n" ? "" : part.slice(1);
  return part;
}

function onlyReads([name, ...args]) {
  if (name === "git") return gitOnlyReads(args);
  return READ_COMMANDS.includes(name) && !args.some((arg) => UNSAFE_OPTIONS[name]?.test(arg));
}

function gitOnlyReads(args) {
  const [subcommand, ...rest] = withoutPlaceOptions(args);
  if (subcommand === "branch") return rest.every((arg) => GIT_BRANCH_LISTING.test(arg));
  return GIT_READS.includes(subcommand) && !rest.some((arg) => UNSAFE_OPTIONS.git.test(arg));
}

// --no-pager and -C <folder> before the subcommand change only where and how git shows its output.
function withoutPlaceOptions(args) {
  if (args[0] === "--no-pager") return withoutPlaceOptions(args.slice(1));
  if (args[0] === "-C" && args.length > 1) return withoutPlaceOptions(args.slice(2));
  return args;
}
