// Usage: node scripts/with-brand.mjs <brand> <command> [...args]
// Sets BRAND for the child process so the same npm script works in PowerShell, cmd and bash.
// A partner brand also gets its own env from env/<brand>/ (see brand-env.mjs); the run is
// refused when a required value is missing or still Selorg's. Root .env files are never written.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modeFor, partnerChildEnv } from "./brand-env.mjs";

const [brand, command, ...args] = process.argv.slice(2);
if (!brand || !command) {
  console.error("Usage: node scripts/with-brand.mjs <brand> <command> [...args]");
  process.exit(1);
}

let brandEnv = {};
if (brand !== "selorg") {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const mode = modeFor(command, args);
  const result = partnerChildEnv({ brand, mode, root, baseEnv: process.env });
  if (result.errors.length) {
    console.error(`[brand] ${brand} (${mode}) is not usable:`);
    result.errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }
  brandEnv = result.env;
  if (result.inherited.length) console.log(`[brand] inherited from Selorg (brand-neutral): ${result.inherited.join(", ")}`);
  if (result.pinned.length) console.log(`[brand] Selorg-only keys blanked for ${brand}: ${result.pinned.join(", ")}`);
}

const child = spawn(command, args, {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, ...brandEnv, BRAND: brand },
});
child.on("exit", (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
