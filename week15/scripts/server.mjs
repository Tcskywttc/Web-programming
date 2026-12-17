import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { createMock } from "./mock.mjs";

const dev = process.argv.includes("--dev");
const host = "127.0.0.1";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".jpg": "image/jpeg",
  ".pdf": "application/pdf",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
const api = createMock();
async function serve(req, res, path) {
  const resource = /^\/(assets|images)\//.test(path) || !!extname(path);
  const file = resource ? path : "/index.html";
  const mime = types[extname(file)];
  if (!mime || !/^\/[\w./-]+$/.test(file) || file.includes("..")) throw Error();
  const body = await readFile(new URL("../dist" + file, import.meta.url));
  res.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-cache" });
  res.end(body);
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (/^\/api(\/|$)/.test(url.pathname)) return await api(req, res, url);
    if (!dev && ["GET", "HEAD"].includes(req.method))
      return await serve(req, res, url.pathname);
  } catch {
    /* 缺失资源与非法路径都返回 404 */
  }
  res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
});
server.listen(dev ? 9015 : 8115, host, async () => {
  if (dev) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: {
        host,
        port: 8015,
        strictPort: true,
        proxy: { "/api": "http://127.0.0.1:9015" },
      },
    });
    await vite.listen();
    vite.printUrls();
  } else console.log("Local V5.0  http://127.0.0.1:8115/todos");
});
