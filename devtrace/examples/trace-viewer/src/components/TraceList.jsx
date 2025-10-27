import TraceCard from './TraceCard'

function TraceList({ traces }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-300 mb-4 flex items-center gap-2">
        <span>Traces</span>
        <span className="text-sm font-mono px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded">
          {traces.length}
        </span>
      </h2>
      {traces.map(trace => (
        <TraceCard key={trace.traceId} trace={trace} />
      ))}
    </div>
  )
}

export default TraceList
