import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import { app as apiApp } from "../backend/dist/app.js";
import frontend from "../frontend/dist/server/server.js";

const clientDirectory = resolve("frontend/dist/client");
const port = Number(process.env.PORT ?? 8080);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT must be a valid TCP port.");
}

const server = createServer(async (incoming, outgoing) => {
  if (incoming.url === "/api" || incoming.url?.startsWith("/api/")) {
    apiApp(incoming, outgoing);
    return;
  }

  try {
    if (await serveStaticAsset(incoming, outgoing)) return;

    const host = incoming.headers.host;
    if (!host) throw new Error("The request did not include a Host header.");

    const forwardedProtocol = incoming.headers["x-forwarded-proto"];
    const protocol = Array.isArray(forwardedProtocol)
      ? forwardedProtocol[0]
      : forwardedProtocol?.split(",")[0];
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (
        value === undefined ||
        name === "connection" ||
        name === "content-length" ||
        name === "host" ||
        name === "keep-alive" ||
        name === "proxy-authenticate" ||
        name === "proxy-authorization" ||
        name === "te" ||
        name === "trailer" ||
        name === "transfer-encoding" ||
        name === "upgrade"
      ) {
        continue;
      }
      headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }

    const method = incoming.method ?? "GET";
    const hasBody = method !== "GET" && method !== "HEAD";
    const request = new Request(
      new URL(incoming.url ?? "/", `${protocol || "http"}://${host}`),
      {
        method,
        headers,
        ...(hasBody
          ? { body: Readable.toWeb(incoming), duplex: "half" }
          : {}),
      },
    );
    const response = await frontend.fetch(request, process.env, undefined);
    outgoing.statusCode = response.status;
    response.headers.forEach((value, name) => {
      if (name !== "set-cookie") outgoing.setHeader(name, value);
    });
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) outgoing.setHeader("set-cookie", cookies);

    if (method === "HEAD" || !response.body) {
      outgoing.end();
      return;
    }
    Readable.fromWeb(response.body).pipe(outgoing);
  } catch (error) {
    console.error("CampusSync request failed:", error);
    if (!outgoing.headersSent) {
      outgoing.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      outgoing.end("The request could not be completed.");
    } else {
      outgoing.destroy(error instanceof Error ? error : undefined);
    }
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`CampusSync listening on port ${port}`);
});

async function serveStaticAsset(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;

  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url ?? "/", "http://localhost").pathname,
    );
  } catch {
    return false;
  }

  const filePath = resolve(clientDirectory, `.${pathname}`);
  if (!filePath.startsWith(`${clientDirectory}${sep}`)) return false;

  let fileInfo;
  try {
    fileInfo = await stat(filePath);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error.code === "ENOENT" || error.code === "ENOTDIR")
    ) {
      return false;
    }
    throw error;
  }
  if (!fileInfo.isFile()) return false;

  const isHashedAsset = pathname.startsWith("/assets/");
  response.writeHead(200, {
    "content-length": fileInfo.size,
    "content-type": contentType(filePath),
    "cache-control": isHashedAsset
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  });
  if (request.method === "HEAD") {
    response.end();
    return true;
  }

  const stream = createReadStream(filePath);
  stream.on("error", (error) => {
    console.error("CampusSync static asset failed:", error);
    response.destroy(error);
  });
  stream.pipe(response);
  return true;
}

function contentType(filePath) {
  const types = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
  };
  return types[extname(filePath).toLowerCase()] ?? "application/octet-stream";
}
