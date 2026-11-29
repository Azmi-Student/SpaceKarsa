import { spawn } from "node:child_process";

const isWin = process.platform === "win32";

function runProcess(label, command, args) {
  const child = spawn(command, args, {
    stdio: ["inherit", "pipe", "pipe"],
    shell: isWin,
  });

  const prefix = `[${label}] `;
  child.stdout?.on("data", (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (line.length > 0) process.stdout.write(`${prefix}${line}\n`);
    }
  });
  child.stderr?.on("data", (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (line.length > 0) process.stderr.write(`${prefix}${line}\n`);
    }
  });

  return child;
}

const web = runProcess("web", "npx", ["next", "dev"]);
const realtime = runProcess("realtime", "npx", [
  "tsx",
  "watch",
  "server/realtime.ts",
]);

let exiting = false;
function shutdown(code = 0) {
  if (exiting) return;
  exiting = true;
  web.kill("SIGTERM");
  realtime.kill("SIGTERM");
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

web.on("exit", (code) => {
  if (!exiting) shutdown(code ?? 0);
});
realtime.on("exit", (code) => {
  if (!exiting && code && code !== 0) {
    process.stderr.write(
      `[realtime] exited with code ${code}; web server remains active.\n`,
    );
  }
});
