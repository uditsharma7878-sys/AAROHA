/**
 * Securely syncs non-empty keys from .env.local to Cloudflare Workers secrets
 * via `wrangler secret bulk` stdin (no temporary files written, zero secret values printed).
 *
 * Usage:
 *   node scripts/sync-cloudflare-secrets.mjs --env preview --app-url https://aaroh-preview.aaroh.workers.dev
 *   node scripts/sync-cloudflare-secrets.mjs --app-url https://aaroh.aaroh.workers.dev
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

function parseArgs(argv) {
  let envName = "";
  let appUrl = "";
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--env" && argv[i + 1]) {
      envName = argv[i + 1];
      i += 1;
    } else if (argv[i] === "--app-url" && argv[i + 1]) {
      appUrl = argv[i + 1];
      i += 1;
    }
  }
  return { envName, appUrl };
}

function readEnvEntries(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(".env.local not found.");
  }
  const entries = {};
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val.length > 0) {
      entries[key] = val;
    }
  }
  return entries;
}

const { envName, appUrl } = parseArgs(process.argv.slice(2));
const envPath = path.join(process.cwd(), ".env.local");
const payload = readEnvEntries(envPath);
if (appUrl) {
  payload.NEXT_PUBLIC_APP_URL = appUrl.replace(/\/+$/, "");
}

const keyNames = Object.keys(payload).sort();
console.log(
  `Uploading ${keyNames.length} variable(s) to Cloudflare${envName ? ` (${envName})` : " (production)"}:`
);
for (const k of keyNames) {
  console.log(` - ${k}`);
}

const args = ["secret", "bulk"];
if (envName) {
  args.push("--env", envName);
}

const wranglerBin = process.platform === "win32" ? "wrangler.cmd" : "wrangler";
const result = spawnSync(wranglerBin, args, {
  input: JSON.stringify(payload),
  encoding: "utf8",
  shell: process.platform === "win32",
  stdio: ["pipe", "inherit", "inherit"],
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
