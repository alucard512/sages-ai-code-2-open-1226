// PreToolUse hook of the review agents (see .claude/agents/review-*.md).
// Keeps a reviewer away from the author's notes and the other reports, so the review starts fresh.
//
//   node .claude/hooks/review-guard.mjs <agent>   (hook JSON on stdin)
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const rules = JSON.parse(readFileSync(new URL("./rules.json", import.meta.url), "utf8"));

const common = [...rules.codePaths, ".claude/rules/", "CLAUDE.md", "node_modules/"];
const runFile = /^\.workflow\/review\/[\w-]+\/(manifest\.md|diff\.patch|(lint|typecheck|e2e)\.log)$/;
// docs/spec/_sledzenie and _tymczasowe hold the author's reasoning, so docs/spec/ is not listed as a whole
const extra = {
  "review-spec": [
    "docs/spec/zmiany/",
    "docs/spec/obszary/",
    "docs/spec/README.md",
    "docs/spec/slownik.md",
    "docs/spec/bledy.md",
  ],
  "review-tech": [],
  "review-security": ["docs/spec/bledy.md"],
};

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    }),
  );
}

try {
  const agent = process.argv[2];
  if (!extra[agent]) throw new Error(`nieznany reviewer: ${agent}`);
  const allowed = [...common, ...extra[agent]];
  const { tool_name: tool, tool_input: input } = JSON.parse(readFileSync(0, "utf8"));

  const target = tool === "Read" ? input.file_path : input.path;
  const relative = target && path.relative(root, path.resolve(root, target)).split(path.sep).join("/");
  const isAllowed =
    relative &&
    (runFile.test(relative) ||
      allowed.some((entry) =>
        entry.endsWith("/") ? `${relative}/`.toLowerCase().startsWith(entry.toLowerCase()) : relative === entry,
      ));

  if (!target) {
    deny(`${tool} wymaga parametru path z dozwolonym katalogiem: ${allowed.join(", ")}`);
  } else if (!isAllowed) {
    deny(`Poza zakresem tego review: ${relative}. Dozwolone: ${allowed.join(", ")} oraz manifest i diff przebiegu.`);
  } else if (tool === "Glob" && (path.isAbsolute(input.pattern) || input.pattern.includes(".."))) {
    deny("Wzorzec Glob podaj względem path, bez ścieżki bezwzględnej i bez „..”.");
  }
} catch (error) {
  // Fail closed: a broken guard must not open the author's notes
  deny(`review-guard nie zadziałał: ${error.message}`);
}
