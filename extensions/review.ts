import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

type ExecResult = {
  stdout: string;
  stderr: string;
  code: number;
};

type ReviewTarget =
  | { kind: "working-tree" }
  | { kind: "commit"; value: string }
  | { kind: "branch"; value: string }
  | { kind: "pr"; value: string };

const MAX_SECTION_CHARS = 30_000;

function trimArg(value: string | undefined): string {
  return (value || "").trim();
}

function limitText(label: string, value: string, maxChars = MAX_SECTION_CHARS): string {
  if (value.length <= maxChars) return value;
  return `${value.slice(0, maxChars)}\n\n[${label} truncated: showing first ${maxChars} characters of ${value.length}]`;
}

function section(title: string, body: string): string {
  return [`<${title}>`, body.trim() || "(empty)", `</${title}>`].join("\n");
}

function isCommitLike(value: string): boolean {
  return /^[0-9a-f]{7,40}$/i.test(value);
}

function isPullRequestLike(value: string): boolean {
  return /^\d+$/.test(value) || /github\.com/.test(value) || /\bpull\b/.test(value);
}

async function exec(pi: ExtensionAPI, command: string, args: string[], timeout = 20_000): Promise<ExecResult> {
  const result = await pi.exec(command, args, { timeout });
  return {
    stdout: result.stdout || "",
    stderr: result.stderr || "",
    code: result.code ?? 0,
  };
}

async function execOk(pi: ExtensionAPI, command: string, args: string[], timeout = 20_000): Promise<boolean> {
  const result = await exec(pi, command, args, timeout);
  return result.code === 0;
}

async function resolveTarget(pi: ExtensionAPI, rawArgs: string): Promise<ReviewTarget> {
  const value = trimArg(rawArgs);
  if (!value) return { kind: "working-tree" };

  if (isPullRequestLike(value)) {
    return { kind: "pr", value };
  }

  if (isCommitLike(value) && await execOk(pi, "git", ["rev-parse", "--verify", `${value}^{commit}`])) {
    return { kind: "commit", value };
  }

  if (await execOk(pi, "git", ["rev-parse", "--verify", value])) {
    return { kind: "branch", value };
  }

  if (await execOk(pi, "git", ["rev-parse", "--verify", `${value}^{commit}`])) {
    return { kind: "commit", value };
  }

  return { kind: "branch", value };
}

function extractUntrackedFiles(statusShort: string): string[] {
  return statusShort
    .split("\n")
    .filter((line) => line.startsWith("?? "))
    .map((line) => line.slice(3).trim())
    .filter(Boolean);
}

async function buildWorkingTreeInput(pi: ExtensionAPI): Promise<{ title: string; body: string; empty: boolean }> {
  const status = await exec(pi, "git", ["status", "--short"]);
  const unstaged = await exec(pi, "git", ["diff", "--no-ext-diff"]);
  const staged = await exec(pi, "git", ["diff", "--cached", "--no-ext-diff"]);

  const statusText = status.stdout.trim();
  const unstagedText = unstaged.stdout.trim();
  const stagedText = staged.stdout.trim();
  const untrackedFiles = extractUntrackedFiles(status.stdout);
  const empty = !statusText && !unstagedText && !stagedText;

  const parts = [
    "Review scope: all uncommitted changes in the current working tree.",
    section("git-status-short", limitText("git status --short", statusText || "(no changes)")),
    section("unstaged-diff", limitText("git diff", unstagedText || "(no unstaged diff)")),
    section("staged-diff", limitText("git diff --cached", stagedText || "(no staged diff)")),
  ];

  if (untrackedFiles.length > 0) {
    parts.push(section("untracked-files", untrackedFiles.join("\n")));
  }

  return {
    title: "working tree",
    body: parts.join("\n\n"),
    empty,
  };
}

async function buildCommitInput(pi: ExtensionAPI, commit: string): Promise<{ title: string; body: string }> {
  const show = await exec(pi, "git", ["show", "--no-ext-diff", "--stat=200,200", commit], 30_000);
  return {
    title: `commit ${commit}`,
    body: [
      `Review scope: commit ${commit}.`,
      section("git-show", limitText(`git show ${commit}`, show.stdout.trim() || show.stderr.trim() || "(no output)")),
    ].join("\n\n"),
  };
}

async function buildBranchInput(pi: ExtensionAPI, branch: string): Promise<{ title: string; body: string }> {
  const diff = await exec(pi, "git", ["diff", "--no-ext-diff", `${branch}...HEAD`], 30_000);
  const stat = await exec(pi, "git", ["diff", "--stat=200,200", `${branch}...HEAD`], 30_000);

  return {
    title: `branch diff vs ${branch}`,
    body: [
      `Review scope: diff between ${branch} and HEAD using git diff ${branch}...HEAD.`,
      section("diff-stat", limitText(`git diff --stat ${branch}...HEAD`, stat.stdout.trim() || "(no diff stat)")),
      section("diff", limitText(`git diff ${branch}...HEAD`, diff.stdout.trim() || "(no diff)")),
    ].join("\n\n"),
  };
}

async function buildPullRequestInput(pi: ExtensionAPI, pr: string): Promise<{ title: string; body: string }> {
  const view = await exec(pi, "gh", ["pr", "view", pr], 30_000);
  if (view.code !== 0) {
    throw new Error(`gh pr view failed: ${view.stderr.trim() || view.stdout.trim() || "unknown error"}`);
  }

  const diff = await exec(pi, "gh", ["pr", "diff", pr], 30_000);
  if (diff.code !== 0) {
    throw new Error(`gh pr diff failed: ${diff.stderr.trim() || diff.stdout.trim() || "unknown error"}`);
  }

  return {
    title: `pull request ${pr}`,
    body: [
      `Review scope: pull request ${pr}.`,
      section("pr-view", limitText(`gh pr view ${pr}`, view.stdout.trim() || "(no PR metadata)")),
      section("pr-diff", limitText(`gh pr diff ${pr}`, diff.stdout.trim() || "(no diff)")),
    ].join("\n\n"),
  };
}

function buildReviewPrompt(scopeTitle: string, input: string): string {
  return [
    `Review these code changes: ${scopeTitle}.`,
    "",
    "Focus on concrete, user-impacting issues in the changed code:",
    "- correctness bugs and regressions",
    "- security problems",
    "- data loss or reliability risks",
    "- significant performance issues",
    "- risky missing tests when the change meaningfully needs coverage",
    "",
    "Do not nitpick style, formatting, naming, or speculative architecture unless they cause a real defect.",
    "",
    "You may use read-only tools to inspect surrounding context or read untracked files if needed. Do not modify files.",
    "",
    "Output format:",
    "1. Short summary (1-3 bullets)",
    "2. Findings",
    "3. Suggested tests",
    "",
    "For each finding include:",
    "- severity: high | medium | low",
    "- file or area",
    "- what is wrong",
    "- why it matters",
    "- a concrete fix suggestion",
    "",
    "If you do not find any meaningful issues, say so clearly and keep the response brief.",
    "",
    "Review input follows.",
    "",
    input,
  ].join("\n");
}

export default function reviewExtension(pi: ExtensionAPI) {
  pi.registerCommand("review", {
    description: "Review uncommitted changes, a commit, a branch, or a PR",
    handler: async (args, ctx) => {
      const gitRoot = await exec(pi, "git", ["rev-parse", "--show-toplevel"]);
      if (gitRoot.code !== 0) {
        ctx.ui.notify("/review requires a git repository", "error");
        return;
      }

      try {
        const target = await resolveTarget(pi, trimArg(args));

        let reviewInput: { title: string; body: string; empty?: boolean };
        if (target.kind === "working-tree") {
          reviewInput = await buildWorkingTreeInput(pi);
          if (reviewInput.empty) {
            ctx.ui.notify("No uncommitted changes to review", "info");
            return;
          }
        } else if (target.kind === "commit") {
          reviewInput = await buildCommitInput(pi, target.value);
        } else if (target.kind === "branch") {
          reviewInput = await buildBranchInput(pi, target.value);
        } else {
          reviewInput = await buildPullRequestInput(pi, target.value);
        }

        const prompt = buildReviewPrompt(reviewInput.title, reviewInput.body);
        pi.sendUserMessage(prompt);
        ctx.ui.notify(`/review queued for ${reviewInput.title}`, "info");
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        ctx.ui.notify(`Review setup failed: ${message}`, "error");
      }
    },
  });
}
