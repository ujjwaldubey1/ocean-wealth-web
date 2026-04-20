import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.join(__dirname, "..");
const srcDir = path.join(webRoot, "..", "oceanwealth-sc1", "target", "idl");
const destDir = path.join(webRoot, "public", "idl");
const files = ["owt_token.json", "owt_vesting.json", "owt_staking.json"];

fs.mkdirSync(destDir, { recursive: true });
for (const f of files) {
  let from = path.join(srcDir, f);
  if (f === "owt_staking.json" && !fs.existsSync(from)) {
    const gen = path.join(
      webRoot,
      "..",
      "oceanwealth-sc1",
      "scripts",
      "gen-owt-staking-idl.mjs"
    );
    console.warn("Missing owt_staking IDL — running fallback generator:", gen);
    execFileSync(process.execPath, [gen], { stdio: "inherit" });
  }
  if (!fs.existsSync(from)) {
    console.error("Missing IDL:", from);
    process.exit(1);
  }
  fs.copyFileSync(from, path.join(destDir, f));
}
console.log("Synced IDLs to", destDir);
