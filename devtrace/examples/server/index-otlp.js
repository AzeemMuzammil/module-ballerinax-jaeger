import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 4318; // OTLP/HTTP default port

// Enable CORS for development
app.use(cors());

// Parse both JSON and Protobuf
app.use(express.json());
app.use(express.raw({ type: 'application/x-protobuf', limit: '10mb' }));

// Serve React app static files
app.use(express.static(join(__dirname, '../trace-viewer/dist')));

// In-memory trace storage
const traceStore = new Map(); // Map<traceId, { traceId, spans: [], resource, scope, firstSeen, lastSeen }>

// Color codes for better readability
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m'
};

function bytesToHex(bytes) {
  if (!bytes) return 'N/A';
  if (typeof bytes === 'string') return bytes;
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

// REST API endpoint to get traces as JSON
app.get('/api/traces', (req, res) => {
  const traces = Array.from(traceStore.values()).sort((a, b) => b.lastSeen - a.lastSeen);

  // Convert to JSON-friendly format with hex IDs
  const tracesData = traces.map(trace => ({
    traceId: trace.traceId,
    spans: trace.spans.map(span => ({
      ...span,
      traceId: bytesToHex(span.traceId),
      spanId: bytesToHex(span.spanId),
      parentSpanId: bytesToHex(span.parentSpanId)
    })),
    resource: trace.resource,
    scope: trace.scope,
    firstSeen: trace.firstSeen,
    lastSeen: trace.lastSeen
  }));

  res.json({ traces: tracesData });
});

// Clear traces endpoint
app.post('/clear', (req, res) => {
  traceStore.clear();
  console.log(`${colors.yellow}🗑️  Trace store cleared${colors.reset}`);
  res.status(200).json({ success: true });
});

// OTLP/HTTP endpoint for traces
app.post('/v1/traces', async (req, res) => {
  const contentType = req.headers['content-type'] || '';

  try {
    let resourceSpans;

    // Handle Protobuf format (default from Java SDK)
    if (contentType.includes('application/x-protobuf') || Buffer.isBuffer(req.body)) {

      // The @opentelemetry/otlp-transformer can decode protobuf
      // But it's complex, so let's use a simpler approach with protobufjs
      const { default: protobuf } = await import('protobufjs');

      // Define the complete OTLP protobuf schema inline
      const root = protobuf.Root.fromJSON({
        nested: {
          opentelemetry: {
            nested: {
              proto: {
                nested: {
                  trace: {
                    nested: {
                      v1: {
                        nested: {
                          TracesData: {
                            fields: {
                              resourceSpans: {
                                rule: 'repeated',
                                type: 'ResourceSpans',
                                id: 1
                              }
                            }
                          },
                          ResourceSpans: {
                            fields: {
                              resource: { type: 'Resource', id: 1 },
                              scopeSpans: { rule: 'repeated', type: 'ScopeSpans', id: 2 },
                              schemaUrl: { type: 'string', id: 3 }
                            }
                          },
                          Resource: {
                            fields: {
                              attributes: { rule: 'repeated', type: 'KeyValue', id: 1 },
                              droppedAttributesCount: { type: 'uint32', id: 2 }
                            }
                          },
                          ScopeSpans: {
                            fields: {
                              scope: { type: 'InstrumentationScope', id: 1 },
                              spans: { rule: 'repeated', type: 'Span', id: 2 },
                              schemaUrl: { type: 'string', id: 3 }
                            }
                          },
                          InstrumentationScope: {
                            fields: {
                              name: { type: 'string', id: 1 },
                              version: { type: 'string', id: 2 },
                              attributes: { rule: 'repeated', type: 'KeyValue', id: 3 },
                              droppedAttributesCount: { type: 'uint32', id: 4 }
                            }
                          },
                          Span: {
                            fields: {
                              traceId: { type: 'bytes', id: 1 },
                              spanId: { type: 'bytes', id: 2 },
                              traceState: { type: 'string', id: 3 },
                              parentSpanId: { type: 'bytes', id: 4 },
                              name: { type: 'string', id: 5 },
                              kind: { type: 'SpanKind', id: 6 },
                              startTimeUnixNano: { type: 'fixed64', id: 7 },
                              endTimeUnixNano: { type: 'fixed64', id: 8 },
                              attributes: { rule: 'repeated', type: 'KeyValue', id: 9 },
                              droppedAttributesCount: { type: 'uint32', id: 10 },
                              events: { rule: 'repeated', type: 'Event', id: 11 },
                              droppedEventsCount: { type: 'uint32', id: 12 },
                              links: { rule: 'repeated', type: 'Link', id: 13 },
                              droppedLinksCount: { type: 'uint32', id: 14 },
                              status: { type: 'Status', id: 15 },
                              flags: { type: 'uint32', id: 16 }
                            }
                          },
                          Event: {
                            fields: {
                              timeUnixNano: { type: 'fixed64', id: 1 },
                              name: { type: 'string', id: 2 },
                              attributes: { rule: 'repeated', type: 'KeyValue', id: 3 },
                              droppedAttributesCount: { type: 'uint32', id: 4 }
                            }
                          },
                          Link: {
                            fields: {
                              traceId: { type: 'bytes', id: 1 },
                              spanId: { type: 'bytes', id: 2 },
                              traceState: { type: 'string', id: 3 },
                              attributes: { rule: 'repeated', type: 'KeyValue', id: 4 },
                              droppedAttributesCount: { type: 'uint32', id: 5 },
                              flags: { type: 'uint32', id: 6 }
                            }
                          },
                          KeyValue: {
                            fields: {
                              key: { type: 'string', id: 1 },
                              value: { type: 'AnyValue', id: 2 }
                            }
                          },
                          AnyValue: {
                            fields: {
                              stringValue: { type: 'string', id: 1 },
                              boolValue: { type: 'bool', id: 2 },
                              intValue: { type: 'int64', id: 3 },
                              doubleValue: { type: 'double', id: 4 },
                              arrayValue: { type: 'ArrayValue', id: 5 },
                              kvlistValue: { type: 'KeyValueList', id: 6 },
                              bytesValue: { type: 'bytes', id: 7 }
                            }
                          },
                          ArrayValue: {
                            fields: {
                              values: { rule: 'repeated', type: 'AnyValue', id: 1 }
                            }
                          },
                          KeyValueList: {
                            fields: {
                              values: { rule: 'repeated', type: 'KeyValue', id: 1 }
                            }
                          },
                          Status: {
                            fields: {
                              message: { type: 'string', id: 2 },
                              code: { type: 'StatusCode', id: 3 }
                            }
                          },
                          SpanKind: {
                            values: {
                              SPAN_KIND_UNSPECIFIED: 0,
                              SPAN_KIND_INTERNAL: 1,
                              SPAN_KIND_SERVER: 2,
                              SPAN_KIND_CLIENT: 3,
                              SPAN_KIND_PRODUCER: 4,
                              SPAN_KIND_CONSUMER: 5
                            }
                          },
                          StatusCode: {
                            values: {
                              STATUS_CODE_UNSET: 0,
                              STATUS_CODE_OK: 1,
                              STATUS_CODE_ERROR: 2
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      const TracesData = root.lookupType('opentelemetry.proto.trace.v1.TracesData');
      const decoded = TracesData.decode(req.body);
      const traceData = TracesData.toObject(decoded, {
        longs: String,
        bytes: Array
      });

      resourceSpans = traceData.resourceSpans;
    }
    // Handle JSON format
    else {
      resourceSpans = req.body.resourceSpans;
    }

    if (resourceSpans && Array.isArray(resourceSpans)) {
      // Group spans by traceId to show trace structure
      const traceMap = new Map();
      let totalSpans = 0;
      const now = new Date();

      // Collect all spans and group by traceId
      resourceSpans.forEach(resourceSpan => {
        if (resourceSpan.scopeSpans) {
          resourceSpan.scopeSpans.forEach(scopeSpan => {
            if (scopeSpan.spans) {
              scopeSpan.spans.forEach(span => {
                const traceId = bytesToHex(span.traceId);
                if (!traceMap.has(traceId)) {
                  traceMap.set(traceId, {
                    spans: [],
                    resource: resourceSpan.resource,
                    scope: scopeSpan.scope
                  });
                }
                traceMap.get(traceId).spans.push(span);
                totalSpans++;
              });
            }
          });
        }
      });

      // Store traces in memory
      traceMap.forEach((traceData, traceId) => {
        if (traceStore.has(traceId)) {
          // Update existing trace
          const existing = traceStore.get(traceId);
          existing.spans.push(...traceData.spans);
          existing.lastSeen = now;
        } else {
          // Add new trace
          traceStore.set(traceId, {
            traceId,
            spans: traceData.spans,
            resource: traceData.resource,
            scope: traceData.scope,
            firstSeen: now,
            lastSeen: now
          });
        }
      });

      // Simple logging - just show received data
      console.log(`${colors.cyan}📨 Received ${totalSpans} span(s) across ${traceMap.size} trace(s) | Total stored: ${traceStore.size} trace(s)${colors.reset}`);
    } else {
      console.log(`${colors.red}⚠️  Invalid OTLP payload - no resourceSpans found${colors.reset}`);
    }

    res.status(200).json({ partialSuccess: {} });
  } catch (error) {
    console.error(`${colors.red}Error processing traces:${colors.reset}`, error.message);
    console.error(error.stack);
    res.status(500).json({ error: error.message });
  }
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', service: 'devtrace-otlp-server' });
});

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, '../trace-viewer/dist/index.html'));
});

app.listen(PORT, () => {
  console.log(`${colors.bright}${colors.cyan}╔════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║   DevTrace OTLP Server Running         ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════╝${colors.reset}`);
  console.log(`\n${colors.green}📡 Listening on: ${colors.bright}http://localhost:${PORT}${colors.reset}`);
  console.log(`${colors.yellow}📝 OTLP endpoint: ${colors.bright}POST /v1/traces${colors.reset}`);
  console.log(`${colors.blue}🔍 Trace viewer: ${colors.bright}http://localhost:${PORT}${colors.reset}`);
  console.log(`${colors.blue}📊 API endpoint: ${colors.bright}GET /api/traces${colors.reset}`);
  console.log(`${colors.blue}💚 Health check: ${colors.bright}GET /health${colors.reset}`);
  console.log(`${colors.magenta}📦 Formats: ${colors.bright}Protobuf & JSON${colors.reset}\n`);
  console.log(`${colors.magenta}Waiting for OTLP traces...${colors.reset}\n`);
});
