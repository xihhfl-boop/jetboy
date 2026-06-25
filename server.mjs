import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(root, "public");
const dataDir = join(root, "data");
const messagesFile = join(dataDir, "messages.json");
const port = Number(process.env.PORT || 4173);

const seedMessages = [
  {
    name: "Jet Boy Fan",
    text: "谢谢 Branden Nadon 把 Nathan 演得那么真实。愿这部电影继续被人看见。",
    date: "2026-06-25",
  },
  {
    name: "Shaaky",
    text: "以 Jet Boy 纪念你，也祝福 Dave Schultz。电影留下的温柔不会消失。",
    date: "2026-06-25",
  },
];

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

async function ensureMessagesFile() {
  await mkdir(dataDir, { recursive: true });
  if (!existsSync(messagesFile)) {
    await writeFile(messagesFile, JSON.stringify(seedMessages, null, 2), "utf8");
  }
}

async function readMessages() {
  await ensureMessagesFile();
  const content = await readFile(messagesFile, "utf8");
  const messages = JSON.parse(content);
  return Array.isArray(messages) ? messages : seedMessages;
}

async function writeMessages(messages) {
  await writeFile(messagesFile, JSON.stringify(messages.slice(0, 200), null, 2), "utf8");
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(value));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 8000) {
        request.destroy();
      }
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function cleanText(value, limit) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

async function handleMessages(request, response) {
  if (request.method === "GET") {
    sendJson(response, 200, await readMessages());
    return;
  }

  if (request.method === "POST") {
    const payload = JSON.parse(await readBody(request));
    const name = cleanText(payload.name, 28);
    const text = cleanText(payload.text, 240);
    const date = cleanText(payload.date, 20) || new Date().toISOString().slice(0, 10);

    if (!name || !text) {
      sendJson(response, 400, { error: "Name and message are required." });
      return;
    }

    const messages = await readMessages();
    messages.unshift({ name, text, date });
    await writeMessages(messages);
    sendJson(response, 201, messages.slice(0, 200));
    return;
  }

  sendJson(response, 405, { error: "Method not allowed." });
}

async function serveStatic(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const safePath = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const file = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
    });
    response.end(file);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}

const server = createServer(async (request, response) => {
  try {
    if (request.url?.startsWith("/api/messages")) {
      await handleMessages(request, response);
      return;
    }

    await serveStatic(request, response);
  } catch (error) {
    sendJson(response, 500, { error: "Server error." });
  }
});

server.listen(port, () => {
  console.log(`Jet Boy memorial site: http://localhost:${port}`);
});
