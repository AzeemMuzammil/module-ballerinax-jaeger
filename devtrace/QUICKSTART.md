# DevTrace Quick Start Guide

Follow these steps to get DevTrace up and running in 5 minutes!

## Prerequisites

- Java 21
- Node.js 16+
- Ballerina 2201.12.0+

## Step 1: Build the DevTrace Module ✅

Simply run the build script:

```bash
cd devtrace
./build.sh
```

**Expected output:** `🎉 DevTrace build complete!`

This will:
- Build the native JAR: `native/build/libs/devtrace-native-0.1.0.jar`
- Download OpenTelemetry dependencies to `ballerina/lib/`
- Update version placeholders in `Ballerina.toml`
- Build and publish the Ballerina package to local repository

Alternatively, you can run the commands manually:
```bash
../gradlew clean build
cd ballerina
bal pack
bal push --repository=local
```

## Step 2: Start the DevTrace Server 🚀

Open a new terminal and run:

```bash
cd devtrace/examples/server
npm install
npm start
```

**Expected output:**
```
DevTrace Server running on http://localhost:9411
Waiting for traces...
```

Keep this terminal running!

## Step 3: Start the Trace Visualizer 📊

Open another new terminal and run:

```bash
cd devtrace/examples/trace-viewer
npm install
npm run dev
```

**Expected output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help

DevTrace API Server running on http://localhost:9411
```

Keep this terminal running and open http://localhost:5173/ in your browser!

## Step 4: Run the MCP Weather Service ☁️

The sample service uses an MCP (Model Context Protocol) weather service. Clone and run it first:

```bash
# Clone the MCP module repository
git clone https://github.com/ballerina-platform/module-ballerina-mcp.git
cd module-ballerina-mcp/examples/servers/mcp-weather-server

# Install dependencies and run
bal run
```

**Expected output:**
```
MCP Weather Server running...
```

Keep this terminal running!

## Step 5: Configure and Run the Sample Ballerina Service 🎉

First, add your WSO2 AI access token to the Config.toml:

```bash
cd devtrace/examples/sample-service
# Edit Config.toml and add your access token
```

Update the `Config.toml` file:
```toml
[ballerina.ai.wso2ProviderConfig]
serviceUrl = "https://dev-tools.wso2.com/ballerina-copilot/v2.0"
accessToken = "YOUR_ACCESS_TOKEN_HERE"
```

Then run the service:

```bash
bal run
```

Then make some requests:

```bash
# Ask about weather
curl -X POST http://localhost:8080/uber \
  -H "Content-Type: application/json" \
  -d '{"query":"What is the weather in Mawanella?"}'

# Ask about weather and fare from Mawanella to Colombo
curl -X POST http://localhost:8080/uber \
  -H "Content-Type: application/json" \
  -d '{"query":"What is the weather in Mawanella? And what is the fare from Mawanella to Colombo based on the weather?"}'
```

Watch the beautiful traces appear in your browser at http://localhost:5173/! 🎨

Each trace card shows:
- 📊 **Timeline View**: Expand to see all spans with visual timeline
- 🤖 **View AI Logs**: Click to see AI-related spans in a detailed modal
- ⏱️ **Duration & Metadata**: Service name, span count, and total duration

### Alternative: Simple cURL Test

Test the server directly with cURL:

```bash
curl -X POST http://localhost:9411/api/traces \
  -H "Content-Type: application/json" \
  -d '{
    "spans": [{
      "traceId": "1234567890abcdef1234567890abcdef",
      "spanId": "abcdef1234567890",
      "parentSpanId": "0000000000000000",
      "name": "Test Span",
      "kind": "SERVER",
      "startTime": 1640000000000000000,
      "endTime": 1640000000100000000,
      "duration": 100000000,
      "status": "OK",
      "attributes": {
        "http.method": "GET",
        "http.url": "/test"
      }
    }]
  }'
```

You should see a beautifully formatted trace card appear in your browser! 🎉

## Troubleshooting

### Build fails with "Unsupported class file version"
- Make sure you're using Java 21
- Check: `java -version`

### Server won't start
- Port 9411 might be in use
- Edit `examples/server/index.js` and change the `PORT` constant
- Check: `lsof -i :9411`

### Trace visualizer won't start
- Port 5173 might be in use
- Check: `lsof -i :5173`

### Cannot find dependencies
- The Ballerina module requires OpenTelemetry JARs
- For full integration, wait for the Ballerina build system integration

## Next Steps

1. ✅ You've built the native library
2. ✅ You've started the trace server (port 9411)
3. ✅ You've started the trace visualizer (http://localhost:5173/)
4. ✅ You've started the MCP weather service
5. ✅ You've run the Ballerina service
6. 🔜 Integration with Ballerina build system (work in progress)

For now, you can use the HTTP endpoint directly to test trace visualization!

## Architecture Overview

```
┌─────────────────┐      HTTP POST       ┌──────────────────────┐
│  Ballerina App  │ ───────────────────> │  DevTrace Viewer     │
│  (Your Service) │   JSON Trace Data    │  (React + Vite)      │
└─────────────────┘                      │  + API Server        │
                                         └──────────────────────┘
                                                   │
                                                   ▼
                                           Browser Visualization
                                           - Timeline View
                                           - AI Logs Modal
                                           - Span Details
```

## Questions?

Check out the full README.md for more details!
