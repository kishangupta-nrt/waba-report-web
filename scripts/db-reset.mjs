import fs from "node:fs";
import path from "node:path";

const file = process.env.WABA_DB_PATH
  ? path.resolve(process.env.WABA_DB_PATH)
  : path.join(process.cwd(), "data", "waba.db");

for (const suffix of ["", "-shm", "-wal"]) {
  const target = `${file}${suffix}`;
  if (fs.existsSync(target)) {
    fs.rmSync(target);
    console.log(`Removed ${target}`);
  }
}

console.log("Local database cleared. It will be re-seeded on the next app start.");
