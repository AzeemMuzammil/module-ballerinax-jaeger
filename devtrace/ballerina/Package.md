## Package Overview

The DevTrace Observability Extension is a lightweight tracing extension for the <a target="_blank" href="https://ballerina.io/">Ballerina</a> language.

It provides a simple HTTP-based implementation for tracing and publishing traces to a development trace server.

## Features

- **HTTP/JSON based** - Simple to implement and debug
- **Lightweight** - Minimal dependencies, no gRPC or Protobuf
- **Development focused** - Perfect for local debugging and development
- **Console logging** - Easy to visualize traces in your terminal

## Enabling DevTrace Extension

To package the DevTrace extension into the Jar, follow these steps:

1. Add the following import to your program:
```ballerina
import ballerinax/devtrace as _;
```

2. Add the following to the `Ballerina.toml` when building your program:
```toml
[package]
org = "my_org"
name = "my_package"
version = "1.0.0"

[build-options]
observabilityIncluded=true
```

3. To enable the extension and publish traces, add the following to the `Config.toml` when running your program:
```toml
[ballerina.observe]
tracingEnabled=true
tracingProvider="devtrace"

[ballerinax.devtrace]
endpoint="http://localhost:9411/api/traces"  # Optional. Default value
timeoutMillis=5000                            # Optional. Default value
maxBatchSize=512                              # Optional. Default value
flushIntervalMillis=1000                      # Optional. Default value
```

## Running the Trace Server

A simple TypeScript/Node.js trace server is provided in the `examples/server` directory:

```bash
cd examples/server
npm install
npm start
```

This will start a server on `http://localhost:9411` that logs all received traces to the console.

## Example Usage

See the `examples/sample-service` directory for a complete example of a Ballerina service with tracing enabled.
