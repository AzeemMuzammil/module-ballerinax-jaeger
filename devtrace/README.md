# Ballerina DevTrace Extension

A lightweight, HTTP-based distributed tracing extension for Ballerina, designed for development and debugging.

## 🎯 Why DevTrace?

While Jaeger is powerful for production, DevTrace is built for **local development**:

- ✅ **Simple HTTP/JSON** - No gRPC, no Protobuf complexity
- ✅ **Lightweight** - Minimal dependencies
- ✅ **Console-first** - See traces in your terminal immediately
- ✅ **Easy to debug** - Plain JSON payloads
- ✅ **Zero infrastructure** - Just run a Node.js script

## 📦 Project Structure

```
devtrace/
├── ballerina/              # Ballerina module
│   ├── Ballerina.toml
│   ├── Package.md
│   └── tracer_provider.bal
├── native/                 # Java implementation
│   ├── src/main/java/
│   │   └── io/ballerina/observe/trace/devtrace/
│   │       ├── DevTracerProvider.java
│   │       ├── HttpSpanExporter.java
│   │       └── module-info.java
│   └── build.gradle
├── examples/
│   ├── server/            # TypeScript trace server
│   └── sample-service/    # Example Ballerina service
└── README.md
```

## 🚀 Quick Start

### 1. Build the DevTrace Module

Build the module from the devtrace directory:

```bash
cd devtrace
../gradlew clean build
```

This will:
- Build `native/build/libs/devtrace-native-0.1.0.jar`
- Download OpenTelemetry dependencies to `ballerina/lib/`
- Update version placeholders in `Ballerina.toml`

Then build and publish the Ballerina package:

```bash
cd ballerina
bal pack
bal push --repository=local
```

### 2. Start the Trace Server

```bash
cd examples/server
npm install
npm start
```

The server will start on `http://localhost:9411` and display all incoming traces.

### 3. Use DevTrace in Your Ballerina Application

**Add to your `Ballerina.toml`:**

```toml
[package]
org = "myorg"
name = "myservice"
version = "1.0.0"

[build-options]
observabilityIncluded = true
```

**Add to your `Config.toml`:**

```toml
[ballerina.observe]
tracingEnabled = true
tracingProvider = "devtrace"

[ballerinax.devtrace]
endpoint = "http://localhost:9411/api/traces"
timeoutMillis = 5000
maxBatchSize = 512
flushIntervalMillis = 1000
```

**Import in your code:**

```ballerina
import ballerinax/devtrace as _;
import ballerina/http;

service / on new http:Listener(8080) {
    resource function get hello() returns string {
        return "Hello, World!";
    }
}
```

### 4. Run and See Traces

```bash
bal run
```

Make requests to your service, and watch the traces appear in the DevTrace server console!

## 🔧 Configuration Options

| Option | Default | Description |
|--------|---------|-------------|
| `endpoint` | `http://localhost:9411/api/traces` | HTTP endpoint for trace server |
| `timeoutMillis` | `5000` | HTTP request timeout |
| `maxBatchSize` | `512` | Maximum spans per batch |
| `flushIntervalMillis` | `1000` | How often to flush spans |

## 📊 Trace Server Features

The included TypeScript server provides:

- **Color-coded console output** for easy reading
- **Formatted timestamps** and durations
- **Attribute display** for span metadata
- **Parent-child relationship** visualization
- **Health check endpoint** at `/health`

## 🆚 DevTrace vs Jaeger

| Feature | DevTrace | Jaeger |
|---------|----------|--------|
| Protocol | HTTP/JSON | gRPC/Protobuf |
| Setup complexity | Low | Medium |
| Dependencies | Minimal | Many (gRPC, Netty, etc.) |
| Best for | Local dev | Production |
| Storage | None (console only) | Persistent |
| UI | Terminal | Web UI |

## 🛠️ Development

### Building Everything

```bash
# From devtrace directory
../gradlew clean build

# Then build and publish Ballerina module
cd ballerina
bal pack
bal push --repository=local
```

## 📝 Example Trace Output

```
========================================
📊 Traces Received at 2025-01-15T10:30:45.123Z
========================================

Total Spans: 2

[Span 1]
  Name: HTTP GET /api/users
  Trace ID: 1234567890abcdef
  Span ID: abcdef1234567890
  Kind: SERVER
  Duration: 45.23ms
  Status: OK
  Attributes:
    http.method: GET
    http.url: /api/users
    http.status_code: 200

[Span 2]
  Name: Database Query
  Trace ID: 1234567890abcdef
  Span ID: fedcba0987654321
  Parent Span: abcdef1234567890
  Kind: CLIENT
  Duration: 12.45ms
  Status: OK

========================================
```

## 🤝 Contributing

This is a development tool - feel free to customize it for your needs!

## 📄 License

Apache License 2.0

## 🔗 Related Projects

- [Ballerina](https://ballerina.io/)
- [OpenTelemetry](https://opentelemetry.io/)
- [Jaeger](https://www.jaegertracing.io/)
