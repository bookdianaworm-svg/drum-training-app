/**
 * TrainingView.tsx
 *
 * Orchestrates pattern playback for a training session:
 * - Accepts a parsed Midi prop
 * - Uses usePatternPlayer for playback lifecycle
 * - Renders Kit2D and ScoreDisplay side-by-side
 * - Wires replay/slowDown callbacks to usePatternPlayer
 * - Shows a modal overlay with summary when ScoreDisplay's showSummary fires
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { Midi } from '@tonejs/midi';
import { usePatternPlayer } from '../../hooks/usePatternPlayer';
import { Kit2D } from '../../visuals/kit-2d/Kit2D';
import { ScoreDisplay } from '../ScoreDisplay/ScoreDisplay';
import type { DrumPieceId } from '../../drumkit-schema';

interface SummaryBreakdown {
  pieceId: DrumPieceId;
  label: string;
  perfect: number;
  good: number;
  miss: number;
  accuracy: number;
}

interface Counts {
  perfect: number;
  good: number;
  miss: number;
}

interface SummaryData {
  counts: Counts;
  breakdowns: SummaryBreakdown[];
  accuracy: number;
}

interface TrainingViewProps {
  midi: Midi;
  initialBpm?: number;
}

export function TrainingView({ midi, initialBpm = 120 }: TrainingViewProps) {
  const [currentBpm, setCurrentBpm] = useState(initialBpm);
  const [showModal, setShowModal] = useState(false);
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const midiRef = useRef(midi);
  midiRef.current = midi;

  const { start, stop, slowDown } = usePatternPlayer();

  // Start playback when component mounts or midi changes
  useEffect(() => {
    start(midi);
    return () => stop();
  }, [midi, start, stop]);

  const handleReplay = useCallback(() => {
    setShowModal(false);
    setSummaryData(null);
    setCurrentBpm(initialBpm);
    // Pass ratio=1 to reset multiplier to normal speed, then replay
    slowDown(midiRef.current, 1.0);
  }, [initialBpm, slowDown]);

  const handleSlowDown = useCallback(() => {
    const newBpm = Math.max(20, currentBpm - 10);
    const ratio = newBpm / currentBpm;
    setCurrentBpm(newBpm);
    setShowModal(false);
    setSummaryData(null);
    slowDown(midiRef.current, ratio);
    return newBpm;
  }, [currentBpm, slowDown]);

  const handleSummaryReady = useCallback((data: SummaryData) => {
    setSummaryData(data);
    setShowModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
  }, []);

  return (
    <div className="relative flex flex-col h-full bg-zinc-900">
      {/* Main content: Kit2D and ScoreDisplay side-by-side */}
      <div className="flex flex-1 gap-4 p-4 overflow-hidden">
        {/* Kit2D - takes up most space */}
        <div className="flex-1 min-w-0">
          <Kit2D />
        </div>

        {/* ScoreDisplay - sidebar */}
        <div className="w-72 flex-shrink-0">
          <ScoreDisplay
            onReplay={handleReplay}
            onSlowDown={handleSlowDown}
            bpm={currentBpm}
            summaryMode="modal"
            onSummaryReady={handleSummaryReady}
          />
        </div>
      </div>

      {/* Modal overlay for summary */}
      {showModal && summaryData && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="bg-zinc-800 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <h2 className="text-2xl font-bold text-white text-center mb-6">Results</h2>

            {/* Overall accuracy */}
            <div className="text-center mb-6">
              <p className="text-5xl font-bold text-blue-400">
                {summaryData.accuracy.toFixed(1)}%
              </p>
              <p className="text-zinc-400 text-sm mt-1">Overall Accuracy</p>
            </div>

            {/* Totals */}
            <div className="flex justify-center gap-6 mb-6">
              <StatBubble label="Perfect" value={summaryData.counts.perfect} color="text-green-400" />
              <StatBubble label="Good" value={summaryData.counts.good} color="text-yellow-400" />
              <StatBubble label="Miss" value={summaryData.counts.miss} color="text-red-400" />
            </div>

            {/* Per-piece breakdown */}
            {summaryData.breakdowns.length > 0 && (
              <div className="space-y-2 mb-6">
                <p className="text-zinc-400 text-sm font-medium">By Piece</p>
                {summaryData.breakdowns.map((bd) => (
                  <div
                    key={bd.pieceId}
                    className="flex items-center justify-between bg-zinc-700 rounded-lg px-4 py-2"
                  >
                    <span className="text-zinc-200 text-sm">{bd.label}</span>
                    <div className="flex gap-4 text-xs">
                      <span className="text-green-400">{bd.perfect}p</span>
                      <span className="text-yellow-400">{bd.good}g</span>
                      <span className="text-red-400">{bd.miss}m</span>
                      <span className="text-zinc-400 w-12 text-right">
                        {bd.accuracy.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleReplay}
                className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg transition-colors text-sm"
              >
                Replay
              </button>
              <button
                onClick={handleSlowDown}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-sm"
              >
                Slow Down ({Math.max(20, currentBpm - 10)} BPM)
              </button>
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 bg-zinc-600 hover:bg-zinc-500 text-white rounded-lg transition-colors text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatBubble({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className={`text-2xl font-bold ${color}`}>{value}</span>
      <span className="text-zinc-400 text-xs">{label}</span>
    </div>
  );
}
