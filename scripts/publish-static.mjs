import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "report-app", "out");
const docsDir = path.join(root, "docs");

if (!fs.existsSync(path.join(outDir, "index.html"))) {
  console.error(`Static export not found at ${outDir}. Run "next build report-app" first.`);
  process.exit(1);
}

fs.rmSync(docsDir, { recursive: true, force: true });
fs.mkdirSync(docsDir, { recursive: true });
fs.cpSync(outDir, docsDir, { recursive: true });
fs.writeFileSync(path.join(docsDir, ".nojekyll"), "", "utf8");

const files = fs.readdirSync(docsDir);
const size = files.reduce((sum, file) => {
  const stat = fs.statSync(path.join(docsDir, file));
  return sum + stat.size;
}, 0);

console.log(
  `Published static dashboard to docs/ · ${files.length} entries · ` +
    `${(size / 1024 / 1024).toFixed(2)} MB at the top level`,
);
