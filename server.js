import http from "http";
import Logger from "./logger.js";

export default function startServer(config) {
  console.log(config);
  const logger = new Logger(config.log.access, config.log.error);

  const backendNumber = Array.isArray(config.proxy.backend)
    ? config.proxy.backend.length
    : 1;
  const targetHosts = config.proxy.backend;
  let index = 0;
  const server = http.createServer((clientReq, clientRes) => {
    const target = Array.isArray(targetHosts)
      ? targetHosts[index]
      : targetHosts;
    index++;
    index >= backendNumber ? (index = 0) : (index = index);
    const url = new URL("http://" + target);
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
    accessLog.backendHost = target;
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
      hostname: url.hostname,
      port: url.port,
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
      logger.emit("logError", errorLog);

      clientRes.writeHead(502);
      clientRes.end("Bad Gateway");
    });

    // stream request body → backend
    clientReq.pipe(proxyReq, { end: true });
  });

  server.listen(config.proxy.port, config.proxy.host, () => {
    console.log(
      "Proxy listening on " + config.proxy.host + ":" + config.proxy.port,
    );
    console.log(
      Array.isArray(targetHosts) ? "Load Balancing for: " : "Backend: ",
      targetHosts,
    );
  });
}
