// A tiny zero-dependency dev server for the static site. Serves dist/ over HTTP and, with
// --watch, rebuilds on any change under src/ and live-reloads the browser via SSE.
//   node src/serve.ts            -> build once, serve dist/ on :8080
//   node src/serve.ts --watch    -> also rebuild + auto-reload on source edits
// Port via --port <n> or PORT env. The reload snippet is injected only into served HTML,
// so the built dist/index.html stays clean for hosting.

import { createServer, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { watch } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join, normalize, extname, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = join(repoRoot, "dist");

const args = process.argv.slice(2);
const optAfter = (flag: string): string | undefined => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const port = Number(process.env.PORT ?? optAfter("--port") ?? 8080);
const doWatch = args.includes("--watch");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const RELOAD_SNIPPET =
  "<script>new EventSource('/__reload').onmessage=function(){location.reload()};</script>";

const clients = new Set<ServerResponse>();

let building = false;
let queued = false;
async function build(): Promise<void> {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  try {
    await run("node", ["src/generate.ts"], { cwd: repoRoot });
    await run("node", ["src/render.ts"], { cwd: repoRoot });
    console.log("✓ rebuilt");
    for (const c of clients) c.write("data: reload\n\n");
  } catch (err) {
    console.error("✗ build failed:\n" + (err instanceof Error ? err.message : String(err)));
  } finally {
    building = false;
    if (queued) {
      queued = false;
      void build();
    }
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  if (url.pathname === "/__reload") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write("retry: 1000\n\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }

  const rel = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const filePath = normalize(join(distRoot, rel));
  if (filePath !== distRoot && !filePath.startsWith(distRoot + sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  try {
    const ext = extname(filePath).toLowerCase();
    if (ext === ".html") {
      let html = await readFile(filePath, "utf8");
      if (doWatch) html = html.replace("</body>", RELOAD_SNIPPET + "</body>");
      res.writeHead(200, { "Content-Type": TYPES[".html"] }).end(html);
    } else {
      const body = await readFile(filePath);
      res.writeHead(200, { "Content-Type": TYPES[ext] ?? "application/octet-stream" }).end(body);
    }
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
});

await build(); // ensure dist/ is fresh before first request

if (doWatch) {
  let timer: NodeJS.Timeout | undefined;
  watch(join(repoRoot, "src"), { recursive: true }, (_event, file) => {
    if (file && file.endsWith(".test.ts")) return; // tests don't affect output
    clearTimeout(timer);
    timer = setTimeout(() => void build(), 120);
  });
  console.log("watching src/ for changes");
}

server.listen(port, () => {
  console.log(`serving dist/ at http://localhost:${port}${doWatch ? "  (live reload on)" : ""}`);
});
