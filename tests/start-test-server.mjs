import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const next = new URL("../node_modules/next/dist/bin/next", import.meta.url);
const preload = new URL("./mock-tmdb.mjs", import.meta.url).href;
const build = spawnSync(process.execPath, ["--import", preload, fileURLToPath(next), "build"], { stdio: "inherit" });
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

process.argv.splice(1, 1, fileURLToPath(next), "start");
await import("./mock-tmdb.mjs");
await import(next.href);
