const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "app");
const defaultModel = "gemini-2.0-flash";

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile();

const port = Number(process.env.PORT || 4173);
const model = process.env.GEMINI_MODEL || defaultModel;

function sendJson(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > 1_000_000) reject(new Error("Request too large"));
    });
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { reject(new Error("Invalid JSON")); }
    });
  });
}

async function handleChat(req, res) {
  let body;
  try { body = await readJson(req); }
  catch (error) { sendJson(res, 400, { error: error.message }); return; }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) { sendJson(res, 400, { error: "Message is required" }); return; }

  if (!process.env.GEMINI_API_KEY) {
    sendJson(res, 503, { error: "GEMINI_API_KEY is not configured on the backend" });
    return;
  }

  const context = body.context && typeof body.context === "object" ? body.context : {};
  const prompt = [
    "You are the AI Growth Analyst inside Festival Growth OS.",
    "Use the supplied live application data as the source of truth.",
    "Distinguish facts, calculations, assumptions and recommendations.",
    "Never invent campaign numbers or claim simulated data is actual performance.",
    "Keep responses concise and explain the calculation or evidence behind recommendations.",
    "Do not execute changes. If asked to create or change anything, state that confirmation is required.",
    "",
    "LIVE APPLICATION DATA:",
    JSON.stringify(context),
    "",
    "USER QUESTION:",
    message
  ].join("\n");

  const endpoint = "https://generativelanguage.googleapis.com/v1beta/interactions";
  try {
    const fallbacks = (process.env.GEMINI_FALLBACK_MODELS || "")
      .split(",").map(value => value.trim()).filter(Boolean);
    const models = [...new Set([model, ...fallbacks])];
    let response;
    for (let index = 0; index < models.length; index++) {
      response = await fetch(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(45_000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({ model: models[index], input: prompt })
      });
      if (![429, 503].includes(response.status) || index === models.length - 1) break;
    }
    const result = await response.json();
    if (!response.ok) {
      const detail = result?.error?.message || `Gemini returned HTTP ${response.status}`;
      sendJson(res, response.status === 400 ? 502 : response.status, { error: detail });
      return;
    }
    const text = result?.outputs?.map(output => output.text || "").filter(Boolean).join("\n").trim()
      || result?.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n").trim();
    sendJson(res, 200, { text: text || "The model returned no text. Please retry.", live: true });
  } catch (error) {
    sendJson(res, 502, { error: `Gemini request failed: ${error.message}` });
  }
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/api/status" && req.method === "GET") {
    sendJson(res, 200, {
      configured: Boolean(process.env.GEMINI_API_KEY),
      liveProvider: "Google Gemini",
      model: process.env.GEMINI_MODEL || model
    });
    return;
  }
  if (url.pathname === "/api/chat" && req.method === "POST") {
    await handleChat(req, res);
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    sendJson(res, 404, { error: "API route not found" });
    return;
  }

  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const filePath = path.resolve(root, "." + pathname);
  if (!filePath.startsWith(root)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Festival Growth OS listening at http://127.0.0.1:${port}`);
  console.log(process.env.GEMINI_API_KEY ? "Gemini backend configured" : "Gemini API key not configured");
});
