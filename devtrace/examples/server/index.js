import express from 'express';

const app = express();
const PORT = 9411;

app.use(express.json());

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

function formatDuration(nanos) {
  const micros = nanos / 1000;
  const millis = micros / 1000;
  if (millis > 1) {
    return `${millis.toFixed(2)}ms`;
  }
  return `${micros.toFixed(2)}μs`;
}

function formatTimestamp(nanos) {
  const millis = nanos / 1_000_000;
  const date = new Date(millis);
  return date.toISOString();
}

function printSpan(span, index) {
  console.log(`${colors.bright}${colors.cyan}[Span ${index + 1}]${colors.reset}`);
  console.log(`  ${colors.green}Name:${colors.reset} ${span.name}`);
  console.log(`  ${colors.yellow}Trace ID:${colors.reset} ${span.traceId}`);
  console.log(`  ${colors.yellow}Span ID:${colors.reset} ${span.spanId}`);
  if (span.parentSpanId && span.parentSpanId !== '0000000000000000') {
    console.log(`  ${colors.yellow}Parent Span:${colors.reset} ${span.parentSpanId}`);
  }
  console.log(`  ${colors.magenta}Kind:${colors.reset} ${span.kind}`);
  console.log(`  ${colors.blue}Duration:${colors.reset} ${formatDuration(span.duration)}`);
  console.log(`  ${colors.blue}Start:${colors.reset} ${formatTimestamp(span.startTime)}`);

  const status = span.status === 'OK' ?
    `${colors.green}${span.status}${colors.reset}` :
    `${colors.red}${span.status}${colors.reset}`;
  console.log(`  ${colors.blue}Status:${colors.reset} ${status}`);

  if (span.attributes && Object.keys(span.attributes).length > 0) {
    console.log(`  ${colors.bright}Attributes:${colors.reset}`);
    Object.entries(span.attributes).forEach(([key, value]) => {
      console.log(`    ${key}: ${value}`);
    });
  }
  console.log('');
}

app.post('/api/traces', (req, res) => {
  const timestamp = new Date().toISOString();

  console.log(`\n${colors.bright}${colors.green}========================================${colors.reset}`);
  console.log(`${colors.bright}📊 Traces Received at ${timestamp}${colors.reset}`);
  console.log(`${colors.bright}${colors.green}========================================${colors.reset}\n`);

  const { spans } = req.body;

  if (spans && Array.isArray(spans)) {
    console.log(`${colors.bright}Total Spans: ${spans.length}${colors.reset}\n`);
    spans.forEach((span, index) => printSpan(span, index));
  } else {
    console.log(`${colors.red}Invalid payload - no spans found${colors.reset}\n`);
  }

  console.log(`${colors.bright}${colors.green}========================================${colors.reset}\n`);

  res.status(200).json({ status: 'ok', spansReceived: spans?.length || 0 });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', service: 'devtrace-server' });
});

app.listen(PORT, () => {
  console.log(`${colors.bright}${colors.cyan}╔════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║   DevTrace Server Running              ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════╝${colors.reset}`);
  console.log(`\n${colors.green}📡 Listening on: ${colors.bright}http://localhost:${PORT}${colors.reset}`);
  console.log(`${colors.yellow}📝 Trace endpoint: ${colors.bright}POST /api/traces${colors.reset}`);
  console.log(`${colors.blue}💚 Health check: ${colors.bright}GET /health${colors.reset}\n`);
  console.log(`${colors.magenta}Waiting for traces...${colors.reset}\n`);
});
