// Claude Code PreToolUse hook: keeps Claude from changing .env files, which hold local secrets.
// A protected file is .env or .env.<anything> in any folder, except .env.example, as in .gitignore.
// A Bash command that names one is blocked too, reads included, since a command can write a file in too many
// ways to tell. It guards against mistakes, not a sandbox: a command that builds the name as it runs gets past it.
import { readFileSync } from "node:fs";

const BLOCK_TOOL_CALL = 2;

const { tool_name: toolName, tool_input: toolInput } = JSON.parse(readFileSync(0, "utf8"));
const envFile = findEnvFile(toolName, toolInput);
if (envFile) {
  process.stderr.write(
    `Blocked: ${envFile} holds local secrets. This project's hook (scripts/claude-hooks/protect-env.mjs) ` +
      "keeps Claude from editing .env files and from running shell commands that name one. " +
      "If it needs a change, ask the user to make it.",
  );
  process.exit(BLOCK_TOOL_CALL);
}

function findEnvFile(toolName, toolInput) {
  const paths = toolName === "Bash" ? wordsIn(toolInput.command) : [toolInput.file_path ?? toolInput.notebook_path];
  return paths.filter(Boolean).map(fileName).find(isEnvFile);
}

// Splits a shell command where a file name can't go on: spaces, quotes, redirects, pipes, and braces.
function wordsIn(command = "") {
  return command.split(/[\s"'`=<>|;&(){},]+/);
}

function fileName(path) {
  return path.split(/[\\/]/).pop();
}

function isEnvFile(name) {
  return name === ".env" || (name.startsWith(".env.") && name !== ".env.example");
}
