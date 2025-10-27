import { useState } from 'react'

const SPAN_KIND_NAMES = ['UNSPECIFIED', 'INTERNAL', 'SERVER', 'CLIENT', 'PRODUCER', 'CONSUMER']

const SPAN_KIND_COLORS = {
  INTERNAL: 'bg-purple-500',
  SERVER: 'bg-green-500',
  CLIENT: 'bg-blue-500',
  PRODUCER: 'bg-yellow-500',
  CONSUMER: 'bg-orange-500',
  UNSPECIFIED: 'bg-gray-500'
}

function SpanRow({ node, traceId, depth, minTime, maxTime }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { span, children } = node

  const startTime = parseInt(span.startTimeUnixNano || 0)
  const endTime = parseInt(span.endTimeUnixNano || 0)
  const duration = endTime - startTime
  const durationMs = (duration / 1_000_000).toFixed(2)

  const status = span.status?.code === 1 || !span.status ? 'ok' : 'error'
  const statusMessage = span.status?.message || ''

  const kindName = SPAN_KIND_NAMES[span.kind] || 'UNSPECIFIED'
  const kindColor = SPAN_KIND_COLORS[kindName] || SPAN_KIND_COLORS.UNSPECIFIED

  const startDate = new Date(startTime / 1_000_000).toLocaleString()
  const endDate = new Date(endTime / 1_000_000).toLocaleString()

  const attributes = span.attributes || []
  const events = span.events || []
  const links = span.links || []

  const getAttrValue = (attr) => {
    const v = attr.value
    return v?.stringValue || v?.intValue || v?.doubleValue || v?.boolValue?.toString() || JSON.stringify(v)
  }

  // Calculate timeline position and width (percentage)
  const traceDuration = maxTime - minTime
  const spanStart = ((startTime - minTime) / traceDuration) * 100
  const spanWidth = ((endTime - startTime) / traceDuration) * 100

  return (
    <>
      {/* Main span row - split into left (name) and right (timeline) */}
      <div className="flex border-b border-gray-800">
        {/* Left side: Span name */}
        <div
          className={`w-[40%] flex items-center gap-2 px-3 py-2 hover:bg-gray-800/50 transition-colors cursor-pointer ${
            isExpanded ? 'bg-gray-800/30' : ''
          }`}
          style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {/* Expand arrow */}
          <svg
            className={`w-3 h-3 text-gray-400 transition-transform flex-shrink-0 ${
              isExpanded ? 'rotate-90' : ''
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
              clipRule="evenodd"
            />
          </svg>

          {/* Span name */}
          <span className="text-sm text-blue-300 truncate flex-1">{span.name || 'unknown'}</span>

          {/* Duration badge */}
          <span className="text-xs text-gray-400 font-mono">{durationMs}ms</span>
        </div>

        {/* Right side: Timeline bar */}
        <div
          className={`w-[60%] relative px-2 py-2 hover:bg-gray-800/30 transition-colors ${
            isExpanded ? 'bg-gray-800/30' : ''
          }`}
        >
          {/* Timeline bar */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 h-5 rounded ${kindColor} opacity-80 hover:opacity-100 transition-opacity cursor-pointer`}
            style={{
              left: `calc(${spanStart}% + 0.5rem)`,
              width: `calc(${Math.max(spanWidth, 0.5)}% - 0.5rem)`
            }}
            title={`${span.name}: ${durationMs}ms`}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {/* Duration label inside bar (if wide enough) */}
            {spanWidth > 5 && (
              <span className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-mono font-semibold">
                {durationMs}ms
              </span>
            )}

            {/* Error indicator */}
            {status === 'error' && (
              <div className="absolute -right-1 -top-1 w-3 h-3 bg-red-500 rounded-full border-2 border-gray-950" />
            )}
          </div>
        </div>
      </div>

      {/* Expanded details - spans full width across both columns */}
      {isExpanded && (
        <div className="border-b border-gray-800 bg-gray-900/50 px-6 py-4 space-y-4">
          {/* Span metadata - using full width now */}
          <div className="grid grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-gray-500">Span ID:</span>
              <code className="ml-2 text-blue-400 font-mono block mt-1">{span.spanId}</code>
            </div>
            {span.parentSpanId && span.parentSpanId !== '0000000000000000' && (
              <div>
                <span className="text-gray-500">Parent ID:</span>
                <code className="ml-2 text-purple-400 font-mono block mt-1">{span.parentSpanId}</code>
              </div>
            )}
            <div>
              <span className="text-gray-500">Kind:</span>
              <span className={`ml-2 px-2 py-0.5 rounded text-xs font-medium ${kindColor} text-white inline-block mt-1`}>
                {kindName}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Status:</span>
              {status === 'ok' ? (
                <span className="ml-2 text-green-400 block mt-1">✓ OK</span>
              ) : (
                <span className="ml-2 text-red-400 block mt-1">✗ ERROR</span>
              )}
            </div>
          </div>

          {/* Timing - two columns */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-gray-500">Start:</span>
              <span className="ml-2 text-gray-300">{startDate}</span>
            </div>
            <div>
              <span className="text-gray-500">End:</span>
              <span className="ml-2 text-gray-300">{endDate}</span>
            </div>
          </div>

          {statusMessage && (
            <div className="bg-red-900/20 border border-red-800 rounded p-3 text-sm">
              <span className="text-red-400 font-medium">Error: </span>
              <span className="text-red-300">{statusMessage}</span>
            </div>
          )}

          {/* Three column layout for attributes, events, links */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Attributes */}
            {attributes.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-400 uppercase">
                  Attributes ({attributes.length})
                </div>
                <div className="bg-gray-950 rounded border border-gray-800 divide-y divide-gray-800 max-h-64 overflow-y-auto">
                  {attributes.map((attr, idx) => (
                    <div key={idx} className="px-3 py-2 text-xs">
                      <div className="text-cyan-400 font-mono font-medium mb-1">{attr.key}</div>
                      <div className="text-gray-300 font-mono break-all">{getAttrValue(attr)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Events */}
            {events.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-400 uppercase">
                  Events ({events.length})
                </div>
                <div className="bg-gray-950 rounded border border-gray-800 divide-y divide-gray-800 max-h-64 overflow-y-auto">
                  {events.map((event, idx) => (
                    <div key={idx} className="px-3 py-2 text-xs">
                      <div className="text-yellow-400 font-medium mb-1">{event.name}</div>
                      <div className="text-gray-400 font-mono text-[10px]">
                        {new Date(parseInt(event.timeUnixNano) / 1_000_000).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Links */}
            {links.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-400 uppercase">
                  Links ({links.length})
                </div>
                <div className="bg-gray-950 rounded border border-gray-800 divide-y divide-gray-800 max-h-64 overflow-y-auto">
                  {links.map((link, idx) => (
                    <div key={idx} className="px-3 py-2 text-xs space-y-1">
                      <div>
                        <span className="text-gray-500">Trace:</span>
                        <code className="ml-2 text-blue-400 font-mono text-[10px] break-all">{link.traceId}</code>
                      </div>
                      <div>
                        <span className="text-gray-500">Span:</span>
                        <code className="ml-2 text-purple-400 font-mono text-[10px]">{link.spanId}</code>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Child spans */}
      {children.map(child => (
        <SpanRow
          key={child.span.spanId}
          node={child}
          traceId={traceId}
          depth={depth + 1}
          minTime={minTime}
          maxTime={maxTime}
        />
      ))}
    </>
  )
}

export default SpanRow
