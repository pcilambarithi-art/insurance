import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const pidPath = path.join(rootDir, "data", "service.json");

if (!fs.existsSync(pidPath)) {
  console.log("[stop] No tracked Galaxy Insurance background service PID file found.");
  process.exit(0);
}

try {
  const info = JSON.parse(fs.readFileSync(pidPath, "utf8"));
  for (const pid of [info.webPid, info.dbPid, info.runnerPid]) {
    if (typeof pid === "number" && pid > 0) {
      try {
        process.kill(pid);
        console.log(`[stop] Stopped PID ${pid}`);
      } catch {}
    }
  }
  fs.unlinkSync(pidPath);
} catch (err) {
  console.error("[stop] Error:", err);
}
