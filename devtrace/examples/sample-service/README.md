# Sample Service with DevTrace

This is an example Ballerina service demonstrating how to use the DevTrace extension for distributed tracing.

## Prerequisites

1. **DevTrace server running**
   ```bash
   cd ../server
   npm install
   npm start
   ```

2. **DevTrace module built and published locally**
   ```bash
   cd ../../ballerina
   bal pack
   bal push --repository=local
   ```

## Running the Sample

```bash
bal run
```

The service will start on `http://localhost:8080`

## Test Endpoints

### 1. Simple Hello
```bash
curl http://localhost:8080/hello
```

### 2. Greeting with name
```bash
curl http://localhost:8080/greet/Alice
```

### 3. Create user (POST with JSON)
```bash
curl -X POST http://localhost:8080/user \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com"}'
```

### 4. Simulate error
```bash
curl http://localhost:8080/error
```

### 5. Search with query parameters
```bash
curl "http://localhost:8080/search?q=ballerina&limit=5"
```

## What to Observe

After making requests, check the DevTrace server console to see:

- **Trace IDs** - Unique identifier for each request
- **Span hierarchy** - Parent-child relationships between operations
- **Timing information** - How long each operation took
- **HTTP metadata** - Method, URL, status codes, etc.
- **Error tracking** - Status of failed operations

## Example Trace Output

When you call `POST /user`, you'll see traces like:

```
[Span 1]
  Name: HTTP POST /user
  Kind: SERVER
  Duration: 15.23ms
  Status: OK
  Attributes:
    http.method: POST
    http.url: /user
    http.status_code: 200

[Span 2]
  Name: generateUserId
  Parent Span: <parent-id>
  Kind: INTERNAL
  Duration: 2.45ms
  Status: OK
```

## Customizing

Edit [main.bal](main.bal) to add your own endpoints and observe how the tracing works!

You can also modify [Config.toml](Config.toml) to change the DevTrace configuration:

```toml
[ballerinax.devtrace]
endpoint = "http://localhost:9411/api/traces"  # Change server URL
timeoutMillis = 5000                            # Request timeout
maxBatchSize = 512                              # Spans per batch
flushIntervalMillis = 1000                      # Flush frequency
```
