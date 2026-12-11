#!/usr/bin/env node
/**
 * One-command setup for a fresh clone:
 *
 *   npm install
 *   npm run dev        (this script runs first via the `predev` hook)
 *
 * Idempotent: every step is skipped when its output already exists, so
 * repeat runs only do cheap existence checks. Steps:
 *   1. Python deps      — `pip install -e evelyn`
 *   2. OpenCodex deps   — `bun install` inside vendor/opencodex
 *   3. Frontend deps    — `npm install` inside ui/frontend (first run only)
 *   4. Frontend build   — `npm run build:ui` when ui/frontend/out is missing
 *
 * Bun resolution order: vendored bun package → bun on PATH → root
 * node_modules/.bin (the `bun` devDependency) → `npx bun` on demand.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const isWin = process.platform === "win32";

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, { cwd: root, stdio: "inherit", ...opts });
  return result.status ?? 1;
}

function ok(cmd, args) {
  return spawnSync(cmd, args, { cwd: root, stdio: "ignore" }).status === 0;
}

function pythonExe() {
  for (const cand of [process.env.PYTHON, "python", "python3"].filter(Boolean)) {
    if (ok(cand, ["--version"])) return cand;
  }
  return null;
}

function bunExe() {
  const bundled = join(root, "vendor", "opencodex", "node_modules", "bun", "bin", isWin ? "bun.exe" : "bun");
  if (existsSync(bundled)) return bundled;
  if (ok("bun", ["--version"])) return "bun";
  const local = join(root, "node_modules", ".bin", isWin ? "bun.exe" : "bun");
  if (existsSync(local)) return local;
  return null;
}

function setupPython() {
  const python = pythonExe();
  if (!python) {
    console.error("[setup] Python >= 3.10 not found on PATH. Install Python, then re-run `npm run dev`.");
    process.exit(1);
  }
  console.log("[setup] Installing Python dependencies (pip install -e evelyn)…");
  if (run(python, ["-m", "pip", "install", "-e", "evelyn"]) !== 0) {
    if (ok(python, ["-c", "import fastapi, uvicorn, openai_codex"])) {
      console.warn("[setup] pip install failed but the runtime imports fine; continuing.");
      return;
    }
    console.error("[setup] pip install failed and runtime imports are broken. Fix the error above and retry.");
    process.exit(1);
  }
}

function setupVendor() {
  const vendor = join(root, "vendor", "opencodex");
  if (!existsSync(join(vendor, "package.json"))) return;
  const bun = bunExe();
  console.log("[setup] Installing OpenCodex dependencies (bun install)…");
  let status;
  if (bun) {
    status = run(bun, ["install"], { cwd: vendor, shell: false });
  } else {
    console.log("[setup] No bun found; fetching it on demand via npx…");
    status = run("npm", ["exec", "--yes", "--package=bun@1.3.14", "--", "bun", "install"], {
      cwd: vendor,
      shell: isWin,
    });
  }
  if (status !== 0) {
    if (existsSync(join(vendor, "node_modules"))) {
      console.warn("[setup] bun install failed but vendor/node_modules exists; continuing.");
      return;
    }
    console.error("[setup] Failed to install OpenCodex dependencies. Install Bun (https://bun.sh) and retry.");
    process.exit(1);
  }
}

function setupFrontend() {
  const frontend = join(root, "ui", "frontend");
  if (!existsSync(join(frontend, "node_modules"))) {
    console.log("[setup] Installing frontend dependencies (first run only)…");
    if (run("npm", ["install"], { cwd: frontend, shell: isWin }) !== 0) {
      console.error("[setup] Frontend npm install failed; see the error above.");
      process.exit(1);
    }
  }
  if (!existsSync(join(frontend, "out", "index.html"))) {
    console.log("[setup] Building the static frontend (npm run build:ui)…");
    if (run("npm", ["run", "build"], { cwd: frontend, shell: isWin }) !== 0) {
      console.error("[setup] Frontend build failed; see the error above.");
      process.exit(1);
    }
  }
}

setupPython();
setupVendor();
setupFrontend();
console.log("[setup] Done.");
