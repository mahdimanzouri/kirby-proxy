import http from "http";
import Logger from "./logger.js";
const logger = new Logger("./logs/access.log", "./logs/error.log");

const TARGET_HOST = "localhost";
const TARGET_PORT = 5000;

const server = http.createServer((clientReq, clientRes) => {
  const now = new Date();
  const startTime = Date.now();
  const accessLog = {
    host: "",
    httpVersion: "",
    method: "",
    uri: "",
    clientIp: "",
    userAgent: "",
    requestHeaders: {},
    status: null,
    responseHeaders: {},
    backendHost: "",
    createdAt: "",
    duration: null,
  };

  const errorLog = { ...accessLog, message: "" };

  // fill request metadata
  accessLog.clientIp = clientReq.socket.remoteAddress;
  accessLog.backendHost = `${TARGET_HOST}:${TARGET_PORT}`;
  accessLog.requestHeaders = clientReq.headers;
  accessLog.host = clientReq.headers.host;
  accessLog.httpVersion = clientReq.httpVersion;
  accessLog.method = clientReq.method;
  accessLog.uri = clientReq.url;
  accessLog.userAgent = clientReq.headers["user-agent"];
  accessLog.createdAt = now.toISOString();

  // copy same data for error log
  Object.assign(errorLog, accessLog);

  // prepare http request options
  const options = {
    hostname: TARGET_HOST,
    port: TARGET_PORT,
    path: clientReq.url,
    method: clientReq.method,
    headers: clientReq.headers,
  };

  // http request to backend
  const proxyReq = http.request(options, (proxyRes) => {
    // store actual response status
    accessLog.status = proxyRes.statusCode;

    // send response to client
    clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);

    // stream backend response → client
    proxyRes.pipe(clientRes, { end: true });

    // when backend finished sending response
    proxyRes.on("end", () => {
      accessLog.duration = Date.now() - startTime + "ms";
      accessLog.responseHeaders = proxyRes.headers;
      logger.emit("logAccess", accessLog);
    });
  });

  // backend/proxy error
  proxyReq.on("error", (err) => {
    errorLog.duration = Date.now() - startTime + "ms";
    errorLog.status = 502;
    errorLog.message = err.message;
    console.log(errorLog);
    logger.emit("logError", errorLog);

    clientRes.writeHead(502);
    clientRes.end("Bad Gateway");
  });

  // stream request body → backend
  clientReq.pipe(proxyReq, { end: true });
});

server.listen(3000, () => {
  console.log("Proxy listening on port 3000");
});
