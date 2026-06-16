import http from "http";

const TARGET_HOST = "localhost";
const TARGET_PORT = [5000, 5001];

const server = http.createServer((clientReq, clientRes) => {
  try {
    const port = TARGET_PORT[Math.round(Math.random())];
    const options = {
      hostname: TARGET_HOST,
      port: port,
      path: clientReq.url,
      method: clientReq.method,
      headers: clientReq.headers,
    };

    const proxyReq = http.request(options, (proxyRes) => {
      // forward status code
      clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);

      // stream response back
      proxyRes.pipe(clientRes, { end: true });
    });

    proxyReq.on("error", (err) => {
      clientRes.writeHead(502);
      clientRes.end("Bad Gateway");
    });

    // stream request body
    clientReq.pipe(proxyReq, { end: true });
  } catch (error) {
    console.log(error);
  }
});

server.listen(3000, () => {
  console.log("Proxy listening on port 3000");
});
