const http = require("http");
const https = require("https");

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT) || 8082;
const DEFAULT_ORIGIN = "http://localhost:8081";
const LOCAL_ORIGIN_RE = new RegExp(
  "^https?://(" +
    "localhost|127\\.0\\.0\\.1|" +
    "10\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}|" +
    "192\\.168\\.\\d{1,3}\\.\\d{1,3}|" +
    "172\\.(1[6-9]|2\\d|3[01])\\.\\d{1,3}\\.\\d{1,3}" +
    ")(:\\d+)?$",
);

const ROUTES = {
  "/sagui-api/siga/deferimento":
    "https://sistemas.ufscar.br/sagui-api/siga/deferimento",
  "/sagui-api/integracoes/pwacesso/consultar-saldo":
    "https://sistemas.ufscar.br/sagui-api/integracoes/pwacesso/consultar-saldo",
  "/ru_api": "https://petbcc.ufscar.br/ru_api/",
  "/ru_api/": "https://petbcc.ufscar.br/ru_api/",
  "/ru_api/notice": "https://petbcc.ufscar.br/ru_api/notice",
};

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (!origin) {
    res.setHeader("Access-Control-Allow-Origin", DEFAULT_ORIGIN);
  } else if (LOCAL_ORIGIN_RE.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Authorization, Accept, Content-Type",
  );
  res.setHeader("Vary", "Origin");
}

function logRequest(method, path, status) {
  console.log(`[proxy] ${method} ${path} -> ${status}`);
}

const server = http.createServer((req, res) => {
  setCorsHeaders(req, res);
  const method = req.method || "GET";
  const path = (req.url || "/").split("?")[0];

  if (method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    logRequest(method, path, 204);
    return;
  }

  if (method !== "GET") {
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Method Not Allowed" }));
    logRequest(method, path, 405);
    return;
  }

  const target = ROUTES[path];
  if (!target) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not Found" }));
    logRequest(method, path, 404);
    return;
  }

  const headers = {
    "User-Agent": req.headers["user-agent"] || "UFSCar-Planner/1.6.0",
  };
  if (req.headers.authorization) {
    headers.Authorization = req.headers.authorization;
  }
  if (req.headers.accept) {
    headers.Accept = req.headers.accept;
  }

  const upstream = https.request(
    target,
    {
      method: "GET",
      headers,
    },
    (upstreamRes) => {
      const status = upstreamRes.statusCode || 502;
      const responseHeaders = {};
      if (upstreamRes.headers["content-type"]) {
        responseHeaders["Content-Type"] = upstreamRes.headers["content-type"];
      }
      res.writeHead(status, responseHeaders);
      upstreamRes.pipe(res);
      logRequest(method, path, status);
    },
  );

  upstream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Bad Gateway" }));
    }
    logRequest(method, path, 502);
  });

  upstream.end();
});

server.listen(PORT, HOST, () => {
  console.log(
    `UFSCar Planner local CORS proxy listening on http://${HOST}:${PORT}`,
  );
  console.log("Allowed routes:");
  for (const route of Object.keys(ROUTES)) {
    console.log(`  GET ${route} -> ${ROUTES[route]}`);
  }
});
