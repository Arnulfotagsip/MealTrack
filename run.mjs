// Runs the backend and frontend together. Ctrl+C stops both.
import { spawn } from "node:child_process";

const script = process.argv[2] ?? "dev";
const apps = ["backend", "frontend"].map((name) =>
  spawn(`npm run ${script}`, { cwd: new URL(name, import.meta.url), shell: true, stdio: "inherit" }),
);

// If one app cannot start, stop the other so a half-running system is never mistaken for a working one.
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const app of apps) {
    if (app.exitCode !== null) continue;
    if (process.platform === "win32") spawn("taskkill", ["/pid", String(app.pid), "/t", "/f"], { stdio: "ignore" });
    else app.kill();
  }
  process.exitCode = code;
}
for (const app of apps) app.on("exit", (code) => stop(code ?? 1));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
