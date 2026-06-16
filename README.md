# Kirby Proxy

A lightweight HTTP(not HTTPS) reverse proxy and load balancer built with Node.js.

Kirby Proxy forwards incoming HTTP requests to one or more backend servers, supports round-robin load balancing, and provides structured access/error logging.

## Features

- Reverse proxy for HTTP services
- Round-robin load balancing across multiple backends
- Access logging
- Error logging
- YAML-based configuration
- CLI support for creating and loading configuration files

---

## Installation

Clone the repository:

```bash
git clone https://github.com/mahdimanzouri/kirby-proxy.git
cd kirby-proxy
```

Install dependencies:

```bash
npm install
```

Required dependencies:

- Node.js (ES Modules enabled)
- `yaml`

---

## Usage

The application supports three commands.

### 1. Show Help

```bash
node index.js -h
# or
npm start -- -h
```

Output:

```text
        -h      help
        -cc [path]      create config   example: -cc ./kirby-config.yaml
        -c [path]       config  example: -c ./kirby-config.yaml
```

---

### 2. Create Configuration File

Generate a new config file from the default template.

```bash
node index.js -cc ./my-config.yaml
# or
npm start -- -cc ./my-config.yaml
```

This copies the default `config.yaml` into your specified location.

---

### 3. Start Proxy Server

Start the proxy using a configuration file.

```bash
node index.js -c ./my-config.yaml
# or
npm start -- -c ./my-config.yaml
```

---

## Configuration

The proxy uses a YAML configuration file.

Example:

```yaml
proxy:
  host: localhost
  port: 3000

  # Single backend
  backend: localhost:5000

log:
  access: ./logs/access.log
  error: ./logs/error.log
```

### Multiple Backends (Load Balancing)

To enable round-robin load balancing:

```yaml
proxy:
  host: localhost
  port: 3000

  backend:
    - localhost:5001
    - localhost:5002
    - localhost:5003

log:
  access: ./logs/access.log
  error: ./logs/error.log
```

Requests will be distributed sequentially:

```text
Request 1 → Backend 1
Request 2 → Backend 2
Request 3 → Backend 3
Request 4 → Backend 1
...
```

---

## How It Works

### Request Flow

1. Client sends HTTP request to proxy server
2. Proxy selects backend server
3. Request is forwarded to backend
4. Backend processes request
5. Response is streamed back to client
6. Request metadata is logged

---

## Logging

The proxy creates two types of logs.

### Access Log

Records successful requests.

Example structure:

```json
{
  "host": "localhost:5000",
  "httpVersion": "1.1",
  "method": "GET",
  "uri": "/d",
  "clientIp": "127.0.0.1",
  "userAgent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
  "requestHeaders": {
    "host": "localhost:5000",
    "connection": "keep-alive",
    "cache-control": "max-age=0",
    "sec-ch-ua": "\"Chromium\";v=\"148\", \"Google Chrome\";v=\"148\", \"Not/A)Brand\";v=\"99\"",
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": "\"Linux\"",
    "upgrade-insecure-requests": "1",
    "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "sec-fetch-site": "none",
    "sec-fetch-mode": "navigate",
    "sec-fetch-user": "?1",
    "sec-fetch-dest": "document",
    "accept-encoding": "gzip, deflate, br, zstd",
    "accept-language": "en-US,en;q=0.9,fa;q=0.8",
    "cookie": "__next_hmr_refresh_hash__=2125; locale=en"
  },
  "status": 404,
  "responseHeaders": {
    "content-type": "text/html",
    "date": "Tue, 16 Jun 2026 16:34:18 GMT",
    "connection": "keep-alive",
    "keep-alive": "timeout=5",
    "transfer-encoding": "chunked"
  },
  "backendHost": "localhost:3001",
  "createdAt": "2026-06-16T16:34:18.294Z",
  "duration": "2ms"
}
```

---

### Error Log

Records failed backend requests.

Example:

```json
{
  "host": "localhost:5000",
  "httpVersion": "1.1",
  "method": "GET",
  "uri": "/",
  "clientIp": "127.0.0.1",
  "userAgent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
  "requestHeaders": {
    "host": "localhost:5000",
    "connection": "keep-alive",
    "cache-control": "max-age=0",
    "sec-ch-ua": "\"Chromium\";v=\"148\", \"Google Chrome\";v=\"148\", \"Not/A)Brand\";v=\"99\"",
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": "\"Linux\"",
    "upgrade-insecure-requests": "1",
    "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "sec-fetch-site": "none",
    "sec-fetch-mode": "navigate",
    "sec-fetch-user": "?1",
    "sec-fetch-dest": "document",
    "accept-encoding": "gzip, deflate, br, zstd",
    "accept-language": "en-US,en;q=0.9,fa;q=0.8",
    "cookie": "__next_hmr_refresh_hash__=2125; locale=en"
  },
  "status": 502,
  "responseHeaders": {},
  "createdAt": "2026-06-16T16:20:20.266Z",
  "duration": "4ms",
  "message": "getaddrinfo EAI_AGAIN undefined"
}
```

Returned to client:

```http
502 Bad Gateway
```

---

## Architecture

### `index.js`

Handles command-line interface.

Responsibilities:

- Parse CLI arguments
- Create config files
- Load YAML config
- Start server

---

### `server.js`

Main proxy server logic.

Responsibilities:

- Create HTTP server
- Forward requests to backend
- Handle round-robin load balancing
- Stream request/response
- Track request timing
- Emit logs

---

### `logger.js`

Create log files and insert access and error logs.

Responsibilities:

- Create log files (error.log and access.log)
- Insert access logs
- Insert error logs

---

## Current Limitations

- HTTP only (no HTTPS)
- No health checks for backend servers
- No retry mechanism
- No sticky sessions
- No WebSocket support
- No rate limiting

---

## License

MIT License

---

This project is useful for learning how reverse proxies and load balancers like NGINX or HAProxy work under the hood.
