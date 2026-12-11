import fs from "node:fs";
import http from "node:http";
import path from "node:path";

/**
 * Preview the exported site exactly as GitHub Pages serves it: under the
 * repository sub-path (default /waba-report-web/).
 *
 *   npm run report:preview
 *   open http://localhost:4173/waba-report-web/
 */
const docsDir = path.resolve(process.cwd(), "docs");
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/waba-report-web").replace(/\/$/, "");
const port = Number(process.env.PORT ?? 4173);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

const server = http.createServer((request, response) => {
  let urlPath = decodeURIComponent((request.url ?? "/").split("?")[0]);

  if (basePath && !urlPath.startsWith(basePath)) {
    response.writeHead(404, { "content-type": "text/plain" }).end("Not found");
    return;
  }
  urlPath = (basePath ? urlPath.slice(basePath.length) : urlPath) || "/";
  if (urlPath.endsWith("/")) urlPath += "index.html";

  const file = path.join(docsDir, urlPath);
  if (!file.startsWith(docsDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404, { "content-type": "text/plain" }).end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": mime[path.extname(file)] ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  fs.createReadStream(file).pipe(response);
});

server.listen(port, () => {
  console.log(`Previewing docs/ at http://localhost:${port}${basePath}/`);
  console.log("Press Ctrl+C to stop.");
});
