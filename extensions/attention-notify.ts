import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { basename } from "node:path";
import { spawn } from "node:child_process";

type NotifyContext = {
  inTmux: boolean;
  termProgram: string;
  isGhostty: boolean;
  isKitty: boolean;
  isWezTerm: boolean;
  isITerm2: boolean;
};

function shellEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function oscEscape(value: string): string {
  return value.replace(/[\u0007\u001b\r\n]/g, " ").replace(/\s+/g, " ").trim();
}

function shortText(value: string | undefined, max = 120): string {
  if (!value) return "";
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes === 0) return `${seconds}s`;
  if (minutes < 60) return `${minutes}m ${seconds}s`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function ringBell(): void {
  process.stdout.write("\u0007");
}

function getNotifyContext(): NotifyContext {
  const termProgram = String(process.env.TERM_PROGRAM || "");
  return {
    inTmux: Boolean(process.env.TMUX),
    termProgram,
    isGhostty: termProgram.toLowerCase() === "ghostty",
    isKitty: Boolean(process.env.KITTY_WINDOW_ID),
    isWezTerm: termProgram === "WezTerm",
    isITerm2: termProgram === "iTerm.app",
  };
}

function notifyOSC777(title: string, body: string): void {
  process.stdout.write(`\x1b]777;notify;${oscEscape(title)};${oscEscape(body)}\x07`);
}

function notifyOSC99(title: string, body: string): void {
  process.stdout.write(`\x1b]99;i=1:d=0;${oscEscape(title)}\x1b\\`);
  process.stdout.write(`\x1b]99;i=1:p=body;${oscEscape(body)}\x1b\\`);
}

function notifyMacOS(title: string, body: string): void {
  const script = `display notification \"${shellEscape(body)}\" with title \"${shellEscape(title)}\"`;
  const child = spawn("osascript", ["-e", script], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
}

function notifyTerminal(title: string, body: string): void {
  const env = getNotifyContext();

  if (env.inTmux) return;
  if (env.isKitty) {
    notifyOSC99(title, body);
    return;
  }
  if (env.isGhostty || env.isWezTerm || env.isITerm2) {
    notifyOSC777(title, body);
  }
}

function systemNotify(title: string, body: string): void {
  if (process.platform === "darwin") {
    notifyMacOS(title, body);
  }
}

function extractLastAssistantText(messages: Array<{ role: string; content?: unknown; stopReason?: string; errorMessage?: string }>): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role !== "assistant") continue;

    if (message.stopReason === "error") {
      return shortText(message.errorMessage || "Agent failed", 120);
    }
    if (message.stopReason === "aborted") {
      return "Agent stopped";
    }

    const content = Array.isArray(message.content) ? message.content : [];
    const text = content
      .filter((part): part is { type: string; text?: string } => Boolean(part && typeof part === "object"))
      .filter((part) => part.type === "text" && typeof part.text === "string")
      .map((part) => part.text || "")
      .join(" ");

    const shortened = shortText(text, 120);
    if (shortened) return shortened;
  }

  return "";
}

export default function attentionNotify(pi: ExtensionAPI) {
  let shouldNotify = false;
  let startedAt = 0;

  pi.on("agent_start", async () => {
    shouldNotify = true;
    startedAt = Date.now();
  });

  pi.on("input", async () => {
    shouldNotify = false;
    return { action: "continue" } as const;
  });

  pi.on("agent_end", async (event, ctx) => {
    if (!shouldNotify) return;

    shouldNotify = false;

    const project = basename(ctx.cwd || "") || "Pi";
    const elapsed = startedAt > 0 ? formatDuration(Date.now() - startedAt) : undefined;
    const summary = extractLastAssistantText(event.messages as Array<{ role: string; content?: unknown; stopReason?: string; errorMessage?: string }>);

    const title = `Pi ready · ${project}`;
    const body = shortText(
      summary ? `Ready in ${elapsed || "a moment"} — ${summary}` : `Ready for input${elapsed ? ` in ${elapsed}` : ""}`,
      180,
    );

    try {
      ringBell();
      notifyTerminal(title, body);
      systemNotify(title, body);
    } catch {
      // Best effort only.
    }
  });
}
