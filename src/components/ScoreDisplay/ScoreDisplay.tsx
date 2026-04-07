/**
 * ScoreDisplay.tsx
 *
 * Displays live scoring during pattern playback:
 * - Running Perfect / Good / Miss counts
 * - Overall accuracy percentage
 *
 * After the pattern ends (no more expected notes in window),
 * shows a summary screen with per-piece breakdowns.
 *
 * Includes Replay and Slow Down (–10 BPM) buttons.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { subscribeGrade, type GradeResult } from '../../engine/grader';
import { getDrumKit } from '../../kit-registry';
import { useMidiStore } from '../../store/midiStore';
import type { DrumPieceId } from '../../drumkit-schema';

interface PieceStats {
  perfect: number;
  good: number;
  miss: number;
}

interface Counts {
  perfect: number;
  good: number;
  miss: number;
}

type Phase = 'running' | 'summary';

interface SummaryBreakdown {
  pieceId: DrumPieceId;
  label: string;
  perfect: number;
  good: number;
  miss: number;
  accuracy: number;
}

interface ScoreDisplayProps {
  /** Called when the user clicks Replay */
  onReplay: () => void;
  /** Called when the user clicks Slow Down; returns the new BPM */
  onSlowDown: () => number;
  /** BPM passed down so onSlowDown can compute the new value */
  bpm: number;
}

export function ScoreDisplay({ onReplay, onSlowDown, bpm }: ScoreDisplayProps) {
  const [phase, setPhase] = useState<Phase>('running');
  const [counts, setCounts] = useState<Counts>({ perfect: 0, good: 0, miss: 0 });
  const [byPiece, setByPiece] = useState<Map<DrumPieceId, PieceStats>>(new Map());
  const [summaryBreakdowns, setSummaryBreakdowns] = useState<SummaryBreakdown[]>([]);

  const activeKitModelName = useMidiStore((s) => s.activeKitModelName);
  const kit = getDrumKit(activeKitModelName);

  // Ref to track if pattern is active
  const patternActiveRef = useRef(true);

  // Reset when a new pattern starts (onReplay is clicked)
  useEffect(() => {
    setPhase('running');
    setCounts({ perfect: 0, good: 0, miss: 0 });
    setByPiece(new Map());
    setSummaryBreakdowns([]);
    patternActiveRef.current = true;
  }, [onReplay]);

  // Listen to gradeResult events
  useEffect(() => {
    const unsubscribe = subscribeGrade((result: GradeResult) => {
      if (result.grade === 'miss') {
        setCounts((c) => ({ ...c, miss: c.miss + 1 }));
        setByPiece((prev) => {
          const next = new Map(prev);
          const stats = next.get(result.pieceId) ?? { perfect: 0, good: 0, miss: 0 };
          next.set(result.pieceId, { ...stats, miss: stats.miss + 1 });
          return next;
        });
      } else if (result.grade === 'good') {
        setCounts((c) => ({ ...c, good: c.good + 1 }));
        setByPiece((prev) => {
          const next = new Map(prev);
          const stats = next.get(result.pieceId) ?? { perfect: 0, good: 0, miss: 0 };
          next.set(result.pieceId, { ...stats, good: stats.good + 1 });
          return next;
        });
      } else {
        setCounts((c) => ({ ...c, perfect: c.perfect + 1 }));
        setByPiece((prev) => {
          const next = new Map(prev);
          const stats = next.get(result.pieceId) ?? { perfect: 0, good: 0, miss: 0 };
          next.set(result.pieceId, { ...stats, perfect: stats.perfect + 1 });
          return next;
        });
      }
    });

    return unsubscribe;
  }, []);

  // After pattern ends, show summary
  const showSummary = useCallback(() => {
    if (phase !== 'running') return;
    patternActiveRef.current = false;

    const breakdowns: SummaryBreakdown[] = [];
    byPiece.forEach((stats, pieceId) => {
      const label = kit?.pieces.find((p) => p.id === pieceId)?.label ?? pieceId;
      const total = stats.perfect + stats.good + stats.miss;
      const accuracy = total > 0 ? ((stats.perfect + stats.good * 0.5) / total) * 100 : 0;
      breakdowns.push({ pieceId, label, ...stats, accuracy });
    });

    // Sort by accuracy descending
    breakdowns.sort((a, b) => b.accuracy - a.accuracy);
    setSummaryBreakdowns(breakdowns);
    setPhase('summary');
  }, [phase, byPiece, kit]);

  // Expose showSummary so the pattern engine or parent can call it
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__drumShowSummary = showSummary;
    return () => {
      delete (window as unknown as Record<string, unknown>).__drumShowSummary;
    };
  }, [showSummary]);

  const total = counts.perfect + counts.good + counts.miss;
  const accuracy = total > 0 ? ((counts.perfect + counts.good * 0.5) / total) * 100 : 0;

  if (phase === 'summary') {
    return (
      <div className="flex flex-col items-center gap-6 p-6 min-w-64">
        <h2 className="text-2xl font-bold text-white">Results</h2>

        {/* Overall accuracy */}
        <div className="text-center">
          <p className="text-5xl font-bold text-blue-400">{accuracy.toFixed(1)}%</p>
          <p className="text-zinc-400 text-sm mt-1">Overall Accuracy</p>
        </div>

        {/* Totals */}
        <div className="flex gap-6">
          <StatBubble label="Perfect" value={counts.perfect} color="text-green-400" />
          <StatBubble label="Good" value={counts.good} color="text-yellow-400" />
          <StatBubble label="Miss" value={counts.miss} color="text-red-400" />
        </div>

        {/* Per-piece breakdown */}
        {summaryBreakdowns.length > 0 && (
          <div className="w-full max-w-sm space-y-2">
            <p className="text-zinc-400 text-sm font-medium">By Piece</p>
            {summaryBreakdowns.map((bd) => (
              <div
                key={bd.pieceId}
                className="flex items-center justify-between bg-zinc-800 rounded-lg px-4 py-2"
              >
                <span className="text-zinc-200 text-sm">{bd.label}</span>
                <div className="flex gap-4 text-xs">
                  <span className="text-green-400">{bd.perfect}p</span>
                  <span className="text-yellow-400">{bd.good}g</span>
                  <span className="text-red-400">{bd.miss}m</span>
                  <span className="text-zinc-400 w-12 text-right">{bd.accuracy.toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-2">
          <button
            onClick={onReplay}
            className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg transition-colors text-sm"
          >
            Replay
          </button>
          <button
            onClick={onSlowDown}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-sm"
          >
            Slow Down ({bpm - 10} BPM)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 p-6 min-w-64">
      {/* Accuracy */}
      <div className="text-center">
        <p className="text-4xl font-bold text-white">{accuracy.toFixed(1)}%</p>
        <p className="text-zinc-400 text-xs mt-0.5">Accuracy</p>
      </div>

      {/* Counts */}
      <div className="flex gap-5">
        <StatBubble label="Perfect" value={counts.perfect} color="text-green-400" />
        <StatBubble label="Good" value={counts.good} color="text-yellow-400" />
        <StatBubble label="Miss" value={counts.miss} color="text-red-400" />
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-2">
        <button
          onClick={onReplay}
          className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg transition-colors text-sm"
        >
          Replay
        </button>
        <button
          onClick={onSlowDown}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-sm"
        >
          Slow Down ({bpm - 10} BPM)
        </button>
      </div>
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
