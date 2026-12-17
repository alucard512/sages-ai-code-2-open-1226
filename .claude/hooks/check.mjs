// Checks shared by the Claude Code hooks and the /implementation skill.
//
//   node .claude/hooks/check.mjs file            PostToolUse hook (hook JSON on stdin)
//   node .claude/hooks/check.mjs stop            Stop hook (hook JSON on stdin)
//   node .claude/hooks/check.mjs commit          PreToolUse hook for Bash/PowerShell (hook JSON on stdin)
//   node .claude/hooks/check.mjs format          run Prettier on uncommitted code files (called by the skill only)
//   node .claude/hooks/check.mjs e2e [pw args]   run Playwright and remember the tested code state
//   node .claude/hooks/check.mjs approve-tests <spec...>  remember specs approved in the RED phase
//   node .claude/hooks/check.mjs hash            print the hash of all code files (used by scripts/workflow.mjs)
//   node .claude/hooks/check.mjs full <dir>      lint, typecheck and e2e; writes checks.json and logs to <dir>
//
// These checks catch mistakes; they are not a security boundary.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const rules = JSON.parse(readFileSync(new URL("./rules.json", import.meta.url), "utf8"));
const statePath = path.join(root, "node_modules/.cache/implementation-check.json");
const tools = {
  eslint: "node_modules/eslint/bin/eslint.js",
  tsc: "node_modules/typescript/bin/tsc",
  prettier: "node_modules/prettier/bin/prettier.cjs",
  playwright: "node_modules/@playwright/test/cli.js",
};
const maxOutput = 8000;

const toRelative = (file) => path.relative(root, path.resolve(root, file)).split(path.sep).join("/");
// A pattern ending with "/" matches a directory, any other pattern matches one file
const matches = (file, pattern) => (pattern.endsWith("/") ? file.startsWith(pattern) : file === pattern);
const matchesAny = (file, patterns) => patterns.some((pattern) => matches(file, pattern));
const isCode = (file) => !file.endsWith(".md") && matchesAny(file, rules.codePaths);
const exists = (file) => existsSync(path.join(root, file));
const hasExtension = (file, extensions) => extensions.includes(path.extname(file));

// git writes warnings with file names to stderr, so it is captured instead of shown
function gitList(args) {
  const output = execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 32 * 1024 * 1024,
  });
  return output.split("\0").filter(Boolean);
}

// Only the staged list covers the whole repository; the other lists are limited to code paths
const stagedFiles = () => gitList(["diff", "--cached", "--name-only", "--no-renames", "-z"]);
const untrackedFiles = () => gitList(["ls-files", "--others", "--exclude-standard", "-z", "--", ...rules.codePaths]);
const trackedChanges = (...base) =>
  gitList(["diff", ...base, "--name-only", "--no-renames", "-z", "--", ...rules.codePaths]);
const unstagedFiles = () => [...trackedChanges(), ...untrackedFiles()];
const changedFiles = () => [...new Set([...trackedChanges("HEAD"), ...untrackedFiles()])];

// Line endings are normalized so a checkout with CRLF does not count as a change
function hashFile(file) {
  if (!exists(file)) return "deleted";
  const content = readFileSync(path.join(root, file), "latin1").replaceAll("\r\n", "\n");
  return createHash("sha1").update(content, "latin1").digest("hex");
}

// One hash for all code files, committed or not
function treeHash() {
  const listed = gitList(["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", ...rules.codePaths]);
  const files = [...new Set(listed)].filter((file) => isCode(file) && exists(file)).sort();
  const hash = createHash("sha1");
  for (const file of files) hash.update(`${file}\0${hashFile(file)}\n`);
  return hash.digest("hex");
}

function readState() {
  try {
    return JSON.parse(readFileSync(statePath, "utf8"));
  } catch {
    return {};
  }
}

function writeState(state) {
  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 2));
}

// Tools are started with node: npx.cmd cannot be spawned without a shell on Windows
function run(tool, args, { inherit = false } = {}) {
  const bin = path.join(root, tools[tool]);
  if (!existsSync(bin)) throw new Error(`Brak narzędzia ${tool}: uruchom npm install.`);
  const result = spawnSync(process.execPath, [bin, ...args], {
    cwd: root,
    encoding: "utf8",
    stdio: inherit ? "inherit" : "pipe",
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  return { ok: result.status === 0, output: output.slice(0, maxOutput), log: output };
}

const readInput = () => JSON.parse(readFileSync(0, "utf8"));
const print = (json) => process.stdout.write(JSON.stringify(json));

function fail(message, code = 2) {
  process.stderr.write(`${message}\n`);
  process.exitCode = code;
}

// Not part of any hook: other sessions and manual edits in this directory must stay as written
function formatChanged() {
  const targets = changedFiles().filter(
    (file) => isCode(file) && exists(file) && hasExtension(file, rules.formatExtensions),
  );
  if (targets.length === 0) {
    console.log("Brak zmienionych plików do formatowania.");
    return;
  }
  const result = run("prettier", ["--write", "--list-different", ...targets]);
  if (!result.ok) {
    fail(`Prettier:\n${result.output}`, 1);
    return;
  }
  console.log(result.output ? `Sformatowane:\n${result.output}` : "Zmienione pliki są już sformatowane.");
}

function checkFile() {
  const filePath = readInput().tool_input?.file_path;
  if (!filePath) return;
  const file = toRelative(filePath);
  if (!isCode(file)) return;

  if (file === rules.schema) {
    print({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext:
          "Zmieniony schemat Prisma: potrzebne npx prisma generate, npx prisma db push (za zgodą użytkownika) i restart serwera deweloperskiego.",
      },
    });
    return;
  }

  if (!exists(file) || !hasExtension(file, rules.lintExtensions)) return;
  const lint = run("eslint", ["--no-warn-ignored", file]);
  if (!lint.ok) fail(`ESLint: ${file}\n${lint.output}`);
}

function checkStop() {
  // The hook already blocked once: let the turn end instead of looping
  if (readInput().stop_hook_active) return;

  const changed = changedFiles().filter(isCode);
  const state = readState();
  const fresh = changed.filter((file) => state.stop?.[file] !== hashFile(file));
  if (fresh.length === 0) return;

  const problems = [];
  const lintable = fresh.filter((file) => exists(file) && hasExtension(file, rules.lintExtensions));
  if (lintable.length > 0) {
    const lint = run("eslint", ["--no-warn-ignored", ...lintable]);
    if (!lint.ok) problems.push(`ESLint:\n${lint.output}`);
  }

  let warning;
  const types = run("tsc", ["--noEmit", "--pretty", "false"]);
  if (!types.ok) {
    const errors = types.output.split("\n").filter((line) => /error TS\d+/.test(line));
    // Generated route types go stale when a route or a branch changes; only a build refreshes them
    if (errors.length > 0 && errors.every((line) => line.startsWith(".next/"))) {
      warning =
        "typecheck: błędy tylko w .next/ (stare typy tras). .next/types odświeża npm run build, .next/dev/types npm run dev.";
    } else {
      problems.push(`typecheck:\n${types.output}`);
    }
  }

  if (problems.length > 0) {
    fail(`Sprawdzenia po zmianach w kodzie nie przeszły:\n\n${problems.join("\n\n")}`);
    return;
  }
  state.stop = Object.fromEntries(changed.map((file) => [file, hashFile(file)]));
  writeState(state);
  if (warning) print({ systemMessage: warning });
}

// Removes heredocs and quoted strings, so a commit message is not read as a command
function stripQuoted(command) {
  return command
    .replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2\b/g, "")
    .replace(/@(['"])\r?\n[\s\S]*?\r?\n\1@/g, '""')
    .replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, '""');
}

const decide = (permissionDecision, reason) =>
  print({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision,
      permissionDecisionReason: reason,
    },
  });

// Prints nothing when there is no objection: "allow" would bypass the permission rules
function checkCommit() {
  const command = stripQuoted(readInput().tool_input?.command ?? "");
  const commit = /\bgit(?:\.exe)?\s+(?:(?:-C|-c)\s+\S+\s+|--[\w-]+(?:=\S+)?\s+)*commit(?![\w-])([^&|;\n]*)/.exec(
    command,
  );
  if (!commit) return;

  // The hook runs before the whole command, so it must see the final index
  if (/\bgit(?:\.exe)?\s[^&|;\n]*?(?<![\w-])(add|rm|mv|restore|reset|stash)(?![\w-])/.test(command)) {
    decide("deny", "Zmiany w indeksie i git commit wywołaj osobnymi poleceniami, żeby dało się sprawdzić zawartość commita.");
    return;
  }
  if (/(^|\s)(-[a-zA-Z]*a[a-zA-Z]*|--all|--include|--only|--)(\s|=|$)/.test(commit[1])) {
    decide("deny", "Bez -a i bez ścieżek w git commit: najpierw git add z listą plików, potem sam commit.");
    return;
  }

  const staged = stagedFiles();
  if (staged.length === 0) return;

  const forbidden = rules.forbidden.flatMap((rule) => {
    const hits = staged.filter((file) => matches(file, rule.path));
    if (hits.length === 0) return [];
    return rule.hideNames ? [`${rule.path} (plików: ${hits.length})`] : hits;
  });
  if (forbidden.length > 0) {
    decide("deny", `Commit zawiera zakazane pliki: ${forbidden.join(", ")}. Usuń je z indeksu (git restore --staged).`);
    return;
  }

  const reasons = [];
  const state = readState();

  const guarded = staged.filter((file) => matchesAny(file, rules.protected));
  if (guarded.length > 0) reasons.push(`Chronione pliki: ${guarded.join(", ")}.`);

  const altered = staged.filter((file) => state.approved?.[file] && state.approved[file] !== hashFile(file));
  if (altered.length > 0) reasons.push(`Testy zmienione po zatwierdzeniu w RED: ${altered.join(", ")}.`);

  if (staged.some((file) => isCode(file) && !matchesAny(file, rules.stampExempt))) {
    if (state.e2e?.hash !== treeHash()) {
      reasons.push("Brak zielonych testów e2e dla obecnego stanu kodu (node .claude/hooks/check.mjs e2e ...).");
    } else if (unstagedFiles().some(isCode)) {
      reasons.push("W katalogu są zmiany kodu spoza commita, więc przetestowany stan różni się od commitowanego.");
    }
  }

  if (reasons.length > 0) decide("ask", reasons.join("\n"));
}

const isPortBusy = (port) =>
  new Promise((resolve) => {
    const socket = connect({ port, host: "localhost" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });

async function runE2e(args) {
  if (args.some((arg) => arg === "--list" || arg === "--pass-with-no-tests")) {
    fail("Ten tryb zapisuje wynik testów, więc nie przyjmuje --list ani --pass-with-no-tests.", 1);
    return;
  }
  // Playwright reuses a running server, which may serve an old build
  const port = Number(process.env.PORT || 3100);
  if (await isPortBusy(port)) {
    fail(`Na porcie ${port} działa serwer: testy mogłyby pójść na starym buildzie. Zatrzymaj go i powtórz.`, 1);
    return;
  }

  const before = treeHash();
  const result = run("playwright", ["test", ...args], { inherit: true });
  const state = readState();
  delete state.e2e;
  if (!result.ok) {
    writeState(state);
    process.exitCode = 1;
    return;
  }
  if (treeHash() !== before) {
    writeState(state);
    fail("Testy przeszły, ale kod zmienił się w trakcie: powtórz przebieg.", 1);
    return;
  }
  writeState({ ...state, e2e: { hash: before, args, at: new Date().toISOString() } });
  console.log("Zapisano znacznik zielonych testów dla obecnego stanu kodu.");
}

// Reports facts for the review: a failed check is a result here, not an error
async function runFull([target]) {
  if (!target) throw new Error("Podaj katalog na wyniki.");
  const directory = path.resolve(root, target);
  mkdirSync(directory, { recursive: true });

  const checks = {};
  const record = (name, status, log) => {
    writeFileSync(path.join(directory, `${name}.log`), `${log}\n`);
    checks[name] = { status, summary: log.split("\n").slice(-12).join("\n") };
    console.log(`${name}: ${status}`);
  };

  const lint = run("eslint", []);
  record("lint", lint.ok ? "passed" : "failed", lint.log);
  const types = run("tsc", ["--noEmit", "--pretty", "false"]);
  record("typecheck", types.ok ? "passed" : "failed", types.log);

  const port = Number(process.env.PORT || 3100);
  if (await isPortBusy(port)) {
    record("e2e", "skipped", `Port ${port} jest zajęty: testy mogłyby pójść na cudzej bazie lub starym buildzie.`);
  } else {
    // The e2e mode owns the green-tests stamp, so it runs as a whole
    const e2e = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "e2e"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    });
    if (e2e.error) throw e2e.error;
    record("e2e", e2e.status === 0 ? "passed" : "failed", `${e2e.stdout}${e2e.stderr}`.trim());
  }
  writeFileSync(path.join(directory, "checks.json"), JSON.stringify({ hash: treeHash(), checks }, null, 2));
}

function approveTests(args) {
  const files = args.map(toRelative);
  const invalid = files.filter((file) => !file.startsWith("e2e/") || !file.endsWith(".spec.ts") || !exists(file));
  if (files.length === 0 || invalid.length > 0) {
    fail(`Podaj istniejące pliki e2e/*.spec.ts. Odrzucone: ${invalid.join(", ") || "brak argumentów"}.`, 1);
    return;
  }
  const state = readState();
  state.approved = { ...state.approved, ...Object.fromEntries(files.map((file) => [file, hashFile(file)])) };
  writeState(state);
  console.log(`Zapamiętano zatwierdzone testy: ${files.join(", ")}`);
}

const modes = {
  file: checkFile,
  stop: checkStop,
  commit: checkCommit,
  format: formatChanged,
  e2e: runE2e,
  "approve-tests": approveTests,
  hash: () => console.log(treeHash()),
  full: runFull,
};
const [mode, ...args] = process.argv.slice(2);

try {
  if (!modes[mode]) throw new Error(`Nieznany tryb: ${mode}. Dostępne: ${Object.keys(modes).join(", ")}.`);
  await modes[mode](args);
} catch (error) {
  // A broken commit check must not silently let the commit through
  if (mode === "commit") decide("ask", `check.mjs nie zadziałał: ${error.message}`);
  else fail(`check.mjs: ${error.message}`, 1);
}
