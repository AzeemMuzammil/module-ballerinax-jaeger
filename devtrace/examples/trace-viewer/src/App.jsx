import { useState, useEffect } from 'react'
import TraceList from './components/TraceList'

function App() {
  const [traces, setTraces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchTraces = async () => {
    try {
      const response = await fetch('http://localhost:4318/api/traces')
      const data = await response.json()
      setTraces(data.traces)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTraces()
    const interval = setInterval(fetchTraces, 2000)
    return () => clearInterval(interval)
  }, [])

  const handleClear = async () => {
    if (!window.confirm('Clear all traces?')) return
    try {
      await fetch('http://localhost:4318/clear', { method: 'POST' })
      setTraces([])
    } catch (err) {
      console.error('Failed to clear traces:', err)
    }
  }

  const totalSpans = traces.reduce((sum, trace) => sum + trace.spans.length, 0)

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-3xl">🔍</div>
              <div>
                <h1 className="text-xl font-bold text-blue-400">DevTrace</h1>
                <p className="text-sm text-gray-400">Distributed Trace Viewer</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="hidden sm:flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-lg">
                  <span className="text-lg">📊</span>
                  <span className="text-gray-400">Traces:</span>
                  <span className="font-mono font-semibold text-blue-400">{traces.length}</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-lg">
                  <span className="text-lg">📦</span>
                  <span className="text-gray-400">Spans:</span>
                  <span className="font-mono font-semibold text-green-400">{totalSpans}</span>
                </div>
              </div>

              <button
                onClick={handleClear}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <span className="text-lg">🗑️</span>
                <span className="hidden sm:inline">Clear All</span>
              </button>
            </div>
          </div>

          {/* Mobile stats */}
          <div className="sm:hidden flex items-center gap-3 mt-3 text-sm">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-lg flex-1">
              <span className="text-lg">📊</span>
              <span className="text-gray-400">Traces:</span>
              <span className="font-mono font-semibold text-blue-400">{traces.length}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-lg flex-1">
              <span className="text-lg">📦</span>
              <span className="text-gray-400">Spans:</span>
              <span className="font-mono font-semibold text-green-400">{totalSpans}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <p className="text-gray-400">Loading traces...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-900/20 border border-red-800 rounded-lg p-4 flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <p className="font-semibold text-red-400">Error</p>
              <p className="text-sm text-red-300">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && traces.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-xl text-gray-400 mb-2">No traces yet</p>
            <p className="text-sm text-gray-500">Waiting for OTLP data...</p>
          </div>
        )}

        {!loading && !error && traces.length > 0 && (
          <TraceList traces={traces} />
        )}
      </main>

    </div>
  )
}

export default App
