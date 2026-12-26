// System clipboard for hub/secret.mjs: read once, then clear. Nothing is printed here.
import { execFileSync } from "node:child_process";

const PS = ["powershell", "-NoProfile", "-Command"];

function tools() {
  if (process.platform === "darwin") return { read: ["pbpaste"], clear: ["pbcopy"], write: ["pbcopy"], hint: "pbpaste/pbcopy" };
  if (process.platform === "win32") return { read: [...PS, "Get-Clipboard -Raw"], clear: [...PS, "Set-Clipboard -Value $null"], write: [...PS, "$input | Set-Clipboard"], hint: "PowerShell" };
  if (process.env.WAYLAND_DISPLAY) return { read: ["wl-paste", "--no-newline"], clear: ["wl-copy", "--clear"], write: ["wl-copy"], hint: "wl-clipboard" };
  return { read: ["xclip", "-selection", "clipboard", "-o"], clear: ["xclip", "-selection", "clipboard"], write: ["xclip", "-selection", "clipboard"], hint: "xclip" };
}

function run([cmd, ...args], hint, output, input = "") {
  try {
    return execFileSync(cmd, args, {
      // xclip stays in the background after a write; waiting for its output would never end
      input, encoding: "utf8", stdio: ["pipe", output, "ignore"], maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, LC_CTYPE: "UTF-8" }, // pbpaste garbles non-ASCII characters without a UTF-8 locale
    });
  } catch (e) {
    if (e.code === "ENOENT") throw new Error(`clipboard tool not found (${hint}); use the \`file\` or \`stdin\` command instead`);
    return ""; // wl-paste and xclip exit with an error when the clipboard is empty
  }
}

export const clipboard = {
  read() { const t = tools(); return run(t.read, t.hint, "pipe"); },
  clear() { const t = tools(); run(t.clear, t.hint, "ignore"); },
  write(text) { const t = tools(); run(t.write, t.hint, "ignore", text); },
};
