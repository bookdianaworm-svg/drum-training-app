import { useState, useCallback } from 'react'
import type { Midi } from '@tonejs/midi'
import { useMidi } from './hooks/useMidi'
import { SessionPersistence } from './components/SessionPersistence/SessionPersistence'
import { KitSelector } from './components/KitSelector/KitSelector'
import { CalibrationWizard } from './components/Calibration/CalibrationWizard'
import { TrainingView } from './components/TrainingView/TrainingView'
import { PatternSelector } from './components/PatternSelector/PatternSelector'
import KitBuilder from './components/KitBuilder/KitBuilder'

type View = 'home' | 'training' | 'calibrate' | 'kitbuilder' | 'select-pattern'

function App() {
  return (
    <>
      <SessionPersistence />
      <AppContent />
    </>
  )
}

function AppContent() {
  const { state, devices, refreshDevices } = useMidi()
  const [view, setView] = useState<View>('home')
  const [selectedMidi, setSelectedMidi] = useState<Midi | null>(null)

  const goHome = useCallback(() => {
    setView('home')
    setSelectedMidi(null)
  }, [])

  const handleSelectPattern = useCallback((midi: Midi) => {
    setSelectedMidi(midi)
  }, [])

  const handlePlayPattern = useCallback((midi: Midi) => {
    setSelectedMidi(midi)
    setView('training')
  }, [])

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
    <div className="min-h-screen bg-zinc-900">
      {view === 'home' && (
        <div className="flex flex-col items-center justify-center min-h-screen gap-8 p-6">
          <div className="text-6xl mb-2">🥁</div>
          <h1 className="text-4xl font-bold text-white">Drum Trainer</h1>

          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-zinc-400 text-sm">Kit:</span>
              <KitSelector />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setView('select-pattern')}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg transition-colors"
              >
                Train
              </button>
              <button
                onClick={() => setView('calibrate')}
                className="px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-white font-semibold rounded-lg transition-colors"
              >
                Calibrate
              </button>
              <button
                onClick={() => setView('kitbuilder')}
                className="px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-white font-semibold rounded-lg transition-colors"
              >
                Kit Builder
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'select-pattern' && (
        <div className="min-h-screen bg-zinc-900 flex flex-col">
          <div className="flex items-center gap-4 p-4 bg-zinc-800 border-b border-zinc-700">
            <button
              onClick={goHome}
              className="flex items-center gap-2 px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-white text-sm rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <span className="text-zinc-400 text-sm">Select a pattern to begin training</span>
          </div>
          <div className="flex-1 overflow-auto">
            <PatternSelector
              onSelect={handleSelectPattern}
              onPlay={handlePlayPattern}
            />
          </div>
        </div>
      )}

      {view === 'training' && selectedMidi && (
        <div className="min-h-screen bg-zinc-900 flex flex-col">
          <div className="flex items-center gap-4 p-4 bg-zinc-800 border-b border-zinc-700">
            <button
              onClick={goHome}
              className="flex items-center gap-2 px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-white text-sm rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <span className="text-zinc-400 text-sm font-medium">Training</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <TrainingView midi={selectedMidi} />
          </div>
        </div>
      )}

      {view === 'calibrate' && (
        <div className="min-h-screen bg-zinc-900 flex flex-col">
          <div className="flex items-center gap-4 p-4 bg-zinc-800 border-b border-zinc-700">
            <button
              onClick={goHome}
              className="flex items-center gap-2 px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-white text-sm rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <span className="text-zinc-400 text-sm font-medium">Calibration</span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <CalibrationWizard />
          </div>
        </div>
      )}

      {view === 'kitbuilder' && (
        <div className="min-h-screen bg-zinc-900 flex flex-col">
          <div className="flex items-center gap-4 p-4 bg-zinc-800 border-b border-zinc-700">
            <button
              onClick={goHome}
              className="flex items-center gap-2 px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-white text-sm rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <span className="text-zinc-400 text-sm font-medium">Kit Builder</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <KitBuilder />
          </div>
        </div>
      )}
    </div>
  )
}

export default App
