import { useState, useMemo } from 'react'
import SpanRow from './SpanRow'
import Modal from './Modal'

function TraceCard({ trace }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [selectedAiSpanId, setSelectedAiSpanId] = useState(null)

  const serviceName = trace.resource?.attributes?.find(
    attr => attr.key === 'service.name'
  )?.value?.stringValue || 'unknown'

  // Calculate trace timeline bounds
  const { minTime, maxTime, totalDuration } = useMemo(() => {
    let min = Infinity
    let max = -Infinity

    trace.spans.forEach(span => {
      const start = parseInt(span.startTimeUnixNano || 0)
      const end = parseInt(span.endTimeUnixNano || 0)
      if (start < min) min = start
      if (end > max) max = end
    })

    return {
      minTime: min,
      maxTime: max,
      totalDuration: (max - min) / 1_000_000 // Convert to ms
    }
  }, [trace.spans])

  // Build span tree
  const buildSpanTree = () => {
    const spanMap = new Map()
    const rootSpans = []

    trace.spans.forEach(span => {
      spanMap.set(span.spanId, { span, children: [] })
    })

    trace.spans.forEach(span => {
      const parentSpanId = span.parentSpanId
      if (!parentSpanId || parentSpanId === '0000000000000000' || !spanMap.has(parentSpanId)) {
        rootSpans.push(spanMap.get(span.spanId))
      } else {
        spanMap.get(parentSpanId).children.push(spanMap.get(span.spanId))
      }
    })

    // Sort root spans by start time (earliest first)
    rootSpans.sort((a, b) => {
      return parseInt(a.span.startTimeUnixNano || 0) - parseInt(b.span.startTimeUnixNano || 0)
    })

    // Sort children by start time
    const sortChildren = (node) => {
      if (node.children.length > 0) {
        node.children.sort((a, b) => {
          return parseInt(a.span.startTimeUnixNano || 0) - parseInt(b.span.startTimeUnixNano || 0)
        })
        node.children.forEach(sortChildren)
      }
    }
    rootSpans.forEach(sortChildren)

    return rootSpans
  }

  const rootSpans = buildSpanTree()

  // Color mapping for AI span types
  const AI_TYPE_COLORS = {
    invoke_agent: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', badge: 'bg-blue-500' },
    chat: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400', badge: 'bg-green-500' },
    execute_tool: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', badge: 'bg-orange-500' }
  }

  // Parse span name to extract type and description
  const parseSpanName = (name) => {
    if (!name) return { type: 'unknown', description: 'Unknown' }
    const firstSpaceIndex = name.indexOf(' ')
    if (firstSpaceIndex !== -1) {
      return {
        type: name.substring(0, firstSpaceIndex),
        description: name.substring(firstSpaceIndex + 1)
      }
    }
    return { type: name, description: '' }
  }

  // Filter and process AI spans
  const { aiSpans, aiSpanHierarchy } = useMemo(() => {
    const filtered = trace.spans.filter(span => {
      const spanTypeAttr = span.attributes?.find(attr => attr.key === 'span.type')
      return spanTypeAttr?.value?.stringValue === 'ai'
    }).sort((a, b) => {
      return parseInt(a.startTimeUnixNano || 0) - parseInt(b.startTimeUnixNano || 0)
    })

    // Build hierarchy based on timeline containment
    const spanMap = new Map()
    const rootSpans = []

    filtered.forEach(span => {
      spanMap.set(span.spanId, { span, children: [] })
    })

    filtered.forEach(span => {
      const spanStart = parseInt(span.startTimeUnixNano || 0)
      const spanEnd = parseInt(span.endTimeUnixNano || 0)

      // Find parent: the shortest span that completely contains this span
      let parent = null
      let minParentDuration = Infinity

      filtered.forEach(potentialParent => {
        if (potentialParent.spanId === span.spanId) return

        const parentStart = parseInt(potentialParent.startTimeUnixNano || 0)
        const parentEnd = parseInt(potentialParent.endTimeUnixNano || 0)
        const parentDuration = parentEnd - parentStart

        // Check if parent completely contains this span
        if (parentStart <= spanStart && parentEnd >= spanEnd && parentDuration < minParentDuration) {
          parent = potentialParent
          minParentDuration = parentDuration
        }
      })

      if (parent) {
        spanMap.get(parent.spanId).children.push(spanMap.get(span.spanId))
      } else {
        rootSpans.push(spanMap.get(span.spanId))
      }
    })

    return { aiSpans: filtered, aiSpanHierarchy: rootSpans }
  }, [trace.spans])

  // Set first span as selected when modal opens
  const selectedSpan = useMemo(() => {
    if (!selectedAiSpanId && aiSpans.length > 0) {
      return aiSpans[0]
    }
    return aiSpans.find(s => s.spanId === selectedAiSpanId) || aiSpans[0]
  }, [selectedAiSpanId, aiSpans])

  return (
    <>
      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden hover:border-gray-700 transition-colors">
        {/* Trace Header */}
        <div className="flex items-center justify-between p-4">
          <div
            className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer hover:bg-gray-800/50 -m-4 p-4 rounded-lg transition-colors"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <svg
              className={`w-5 h-5 text-blue-400 transition-transform flex-shrink-0 ${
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

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-gray-500 font-medium">TRACE ID</span>
                <code className="text-sm font-mono text-blue-400 truncate">{trace.traceId}</code>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-400">
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  <span className="font-medium text-green-400">{trace.spans.length}</span> spans
                </span>
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                  </svg>
                  {serviceName}
                </span>
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {totalDuration.toFixed(2)}ms
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0 ml-3">
            {/* View AI Logs Button */}
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsAiModalOpen(true)
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <span>View AI Logs</span>
            </button>

            <div className="text-xs text-gray-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {new Date(trace.lastSeen).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Trace Content - Timeline View */}
        {isExpanded && (
          <div className="border-t border-gray-800 bg-gray-950/50">
            {/* Timeline Header */}
            <div className="flex border-b border-gray-800 bg-gray-900/50">
              <div className="w-[40%] px-4 py-2 text-xs font-semibold text-gray-400 uppercase border-r border-gray-800">
                Span Name
              </div>
              <div className="w-[60%] px-4 py-2 text-xs font-semibold text-gray-400 uppercase">
                Timeline ({totalDuration.toFixed(2)}ms)
              </div>
            </div>

            {/* Span Rows */}
            <div>
              {rootSpans.map(node => (
                <SpanRow
                  key={node.span.spanId}
                  node={node}
                  traceId={trace.traceId}
                  depth={0}
                  minTime={minTime}
                  maxTime={maxTime}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* AI Logs Modal */}
      <Modal isOpen={isAiModalOpen} onClose={() => setIsAiModalOpen(false)}>
        <div className="flex flex-col h-full">
          {/* Modal Header */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-purple-400">AI Logs</h2>
              <p className="text-sm text-gray-400 mt-1">Trace: {trace.traceId}</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <span className="text-sm font-semibold text-purple-400">{aiSpans.length} AI Spans</span>
            </div>
          </div>

          {aiSpans.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <svg className="w-16 h-16 mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <p className="text-lg">No AI spans found in this trace</p>
              <p className="text-sm text-gray-500 mt-1">AI spans have attribute: span.type = &quot;ai&quot;</p>
            </div>
          ) : (
            <div className="flex gap-4 flex-1 overflow-hidden">
              {/* Left: Badge Hierarchy */}
              <div className="w-[35%] border-r border-gray-700 pr-4 overflow-auto">
                <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Span Timeline</h3>
                {(() => {
                  const renderSpanBadge = (node, depth = 0) => {
                    const { type, description } = parseSpanName(node.span.name)
                    const colors = AI_TYPE_COLORS[type] || AI_TYPE_COLORS.execute_tool
                    const isSelected = selectedSpan?.spanId === node.span.spanId

                    return (
                      <div key={node.span.spanId} style={{ marginLeft: `${depth * 1.5}rem` }}>
                        <button
                          onClick={() => setSelectedAiSpanId(node.span.spanId)}
                          className={`w-full text-left mb-2 px-3 py-2 rounded-lg border transition-all ${
                            isSelected
                              ? `${colors.bg} ${colors.border} border-2`
                              : 'bg-gray-800 border-gray-700 hover:bg-gray-750'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${colors.badge}`} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={`text-xs font-bold ${colors.text}`}>{type}</span>
                                {description && <span className="text-xs text-gray-400">-</span>}
                                {description && <span className="text-xs text-gray-300 truncate">{description}</span>}
                              </div>
                            </div>
                          </div>
                        </button>
                        {node.children.map(child => renderSpanBadge(child, depth + 1))}
                      </div>
                    )
                  }

                  return aiSpanHierarchy.map(node => renderSpanBadge(node))
                })()}
              </div>

              {/* Right: Selected Span Details */}
              <div className="flex-1 overflow-auto">
                {selectedSpan && (() => {
                  const { type, description } = parseSpanName(selectedSpan.name)
                  const colors = AI_TYPE_COLORS[type] || AI_TYPE_COLORS.execute_tool
                  const startTime = parseInt(selectedSpan.startTimeUnixNano || 0)
                  const endTime = parseInt(selectedSpan.endTimeUnixNano || 0)
                  const duration = ((endTime - startTime) / 1_000_000).toFixed(2)
                  const startDate = new Date(startTime / 1_000_000).toLocaleString()

                  const getAttrValue = (attr) => {
                    const v = attr.value
                    return v?.stringValue || v?.intValue || v?.doubleValue || v?.boolValue?.toString() || JSON.stringify(v)
                  }

                  return (
                    <div className="space-y-4">
                      {/* Span Header */}
                      <div className={`p-4 rounded-lg border ${colors.bg} ${colors.border}`}>
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className={`text-lg font-bold ${colors.text}`}>{type}</span>
                              {description && <span className="text-gray-400">-</span>}
                              {description && <span className="text-lg text-gray-200">{description}</span>}
                            </div>
                            <code className="text-xs text-gray-500 font-mono">{selectedSpan.spanId}</code>
                          </div>
                          <div className="text-right">
                            <div className={`text-xl font-mono font-bold ${colors.text}`}>{duration}ms</div>
                            <div className="text-xs text-gray-500">{startDate}</div>
                          </div>
                        </div>
                      </div>

                      {/* Attributes */}
                      {selectedSpan.attributes && selectedSpan.attributes.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 uppercase mb-2">Attributes</h4>
                          <div className="bg-gray-800 rounded-lg border border-gray-700 divide-y divide-gray-700 max-h-64 overflow-y-auto">
                            {selectedSpan.attributes.map((attr, idx) => (
                              <div key={idx} className="px-3 py-2.5 flex flex-col gap-1">
                                <span className="text-xs text-cyan-400 font-mono font-medium">{attr.key}</span>
                                <span className="text-sm text-gray-200 font-mono break-all pl-2">{getAttrValue(attr)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Events */}
                      {selectedSpan.events && selectedSpan.events.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 uppercase mb-2">Events</h4>
                          <div className="bg-gray-800 rounded-lg border border-gray-700 divide-y divide-gray-700">
                            {selectedSpan.events.map((event, idx) => (
                              <div key={idx} className="px-3 py-2.5">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-sm text-yellow-400 font-semibold">{event.name}</span>
                                  <span className="text-xs text-gray-500 font-mono">
                                    {new Date(parseInt(event.timeUnixNano) / 1_000_000).toLocaleString()}
                                  </span>
                                </div>
                                {event.attributes && event.attributes.length > 0 && (
                                  <div className="mt-2 space-y-1 pl-3 border-l-2 border-yellow-500/30">
                                    {event.attributes.map((attr, attrIdx) => (
                                      <div key={attrIdx} className="flex flex-col gap-0.5">
                                        <span className="text-xs text-cyan-400 font-mono">{attr.key}</span>
                                        <span className="text-xs text-gray-300 font-mono pl-2">{getAttrValue(attr)}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Links */}
                      {selectedSpan.links && selectedSpan.links.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 uppercase mb-2">Links</h4>
                          <div className="bg-gray-800 rounded-lg border border-gray-700 divide-y divide-gray-700">
                            {selectedSpan.links.map((link, idx) => (
                              <div key={idx} className="px-3 py-2.5 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-500">Trace:</span>
                                  <code className="text-xs text-blue-400 font-mono">{link.traceId}</code>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-500">Span:</span>
                                  <code className="text-xs text-purple-400 font-mono">{link.spanId}</code>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}

export default TraceCard
