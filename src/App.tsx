import { useMidi } from './hooks/useMidi'

function App() {
  const { state, devices, refreshDevices } = useMidi()

  if (state.status === 'idle' || state.status === 'initializing') {
    return null
  }

  if (state.status === 'unsupported') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-900">
        <div className="max-w-md text-center px-6">
          <div className="text-6xl mb-6">🥁</div>
          <h1 className="text-2xl font-bold text-white mb-4">Web MIDI Not Supported</h1>
          <p className="text-zinc-400 mb-6">
            This app requires a browser with Web MIDI support. Please use Chrome or Edge.
          </p>
          <a
            href="https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 underline"
          >
            Learn more about Web MIDI
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-900">
        <div className="max-w-md text-center px-6">
          <div className="text-6xl mb-6">🥁</div>
          <h1 className="text-2xl font-bold text-white mb-4">MIDI Error</h1>
          <p className="text-zinc-400 mb-6">{state.message}</p>
        </div>
      </div>
    )
  }

  if (state.status === 'ready' && devices.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-900">
        <div className="max-w-md text-center px-6">
          <div className="text-6xl mb-6">🥁</div>
          <h1 className="text-2xl font-bold text-white mb-4">No MIDI Drum Kit Detected</h1>
          <p className="text-zinc-400 mb-6">
            Plug in your kit via USB and refresh the page.
          </p>
          <button
            onClick={refreshDevices}
            className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <h1 className="text-4xl font-bold text-white">Drum Trainer</h1>
    </div>
  )
}

export default App
