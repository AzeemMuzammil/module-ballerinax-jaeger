# DevTrace Server

A simple HTTP server that receives and displays traces from the DevTrace Ballerina extension.

## Features

- **Console logging** - All traces are beautifully formatted and logged to console
- **Color-coded output** - Easy to read trace information with syntax highlighting
- **Health check** - Simple health endpoint for monitoring

## Quick Start

### Install dependencies

```bash
npm install
```

### Start the server

```bash
npm start
```

The server will start on `http://localhost:9411`

### For development (with auto-reload)

```bash
npm run dev
```

## API Endpoints

### POST /api/traces

Receives trace data from Ballerina applications.

**Request Body:**
```json
{
  "spans": [
    {
      "traceId": "...",
      "spanId": "...",
      "name": "HTTP GET /hello",
      "kind": "SERVER",
      "startTime": 1234567890000000000,
      "endTime": 1234567890100000000,
      "duration": 100000000,
      "status": "OK",
      "attributes": {
        "http.method": "GET",
        "http.url": "/hello"
      }
    }
  ]
}
```

**Response:**
```json
{
  "status": "ok",
  "spansReceived": 1
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "service": "devtrace-server"
}
```

## Example Output

When traces are received, you'll see output like:

```
========================================
📊 Traces Received at 2025-01-15T10:30:45.123Z
========================================

Total Spans: 2

[Span 1]
  Name: HTTP GET /api/users
  Trace ID: 1234567890abcdef1234567890abcdef
  Span ID: abcdef1234567890
  Kind: SERVER
  Duration: 45.23ms
  Start: 2025-01-15T10:30:45.100Z
  Status: OK
  Attributes:
    http.method: GET
    http.url: /api/users
    http.status_code: 200

[Span 2]
  Name: Database Query
  Trace ID: 1234567890abcdef1234567890abcdef
  Span ID: 1234567890abcdef
  Parent Span: abcdef1234567890
  Kind: CLIENT
  Duration: 12.45ms
  Start: 2025-01-15T10:30:45.110Z
  Status: OK

========================================
```

## Configuration

By default, the server listens on port `9411`. To change the port, edit `index.js`:

```javascript
const PORT = 9411; // Change this value
```
