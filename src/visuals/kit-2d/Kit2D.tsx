import { useState, useEffect, useRef } from 'react';
import { useMidiStore } from '../../store/midiStore';
import { useKitEvents } from '../../hooks/useKitEvents';
import { getDrumKit } from '../../kit-registry';
import type { DrumPieceId } from '../../drumkit-schema';
import { subscribeGrade, type Grade } from '../../engine/grader';
import { subscribe as subscribeExpectedNote } from '../../engine/pattern-engine';

const FLASH_DURATION_MS = 150;
const PULSE_DURATION_MS = 300;
const DEFAULT_COLOR = '#9ca3af';

const GRADE_COLORS: Record<Grade, string> = {
  perfect: '#22c55e',
  good: '#eab308',
  miss: '#ef4444',
};

interface GradeFlash {
  grade: Grade;
  shaking: boolean;
}

export function Kit2D() {
  const activeKitModelName = useMidiStore((s) => s.activeKitModelName);
  const kit = getDrumKit(activeKitModelName);
  const { lastEvent } = useKitEvents(activeKitModelName);

  const [gradeFlashes, setGradeFlashes] = useState<Record<DrumPieceId, GradeFlash>>({});
  const [pulsingRings, setPulsingRings] = useState<Set<DrumPieceId>>(new Set());
  const lastEventRef = useRef(lastEvent);
  const noteToPieceId = useRef<Map<number, DrumPieceId>>(new Map());

  // Trigger flash when a new noteOn event arrives
  useEffect(() => {
    if (!lastEvent || lastEvent === lastEventRef.current) return;
    lastEventRef.current = lastEvent;

    const { pieceId } = lastEvent;

    setGradeFlashes((prev) => ({
      ...prev,
      [pieceId]: { grade: 'perfect', shaking: false },
    }));

    const timeout = setTimeout(() => {
      setGradeFlashes((prev) => {
        const next = { ...prev };
        delete next[pieceId];
        return next;
      });
    }, FLASH_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [lastEvent]);

  // Build midiNote -> pieceId lookup when kit changes
  useEffect(() => {
    if (!kit) return;
    const map = new Map<number, DrumPieceId>();
    for (const piece of kit.pieces) {
      for (const note of piece.midiNotes) {
        map.set(note, piece.id);
      }
    }
    noteToPieceId.current = map;
  }, [kit]);

  // Subscribe to expectedNote events and show pulsing ring
  useEffect(() => {
    const unsubscribe = subscribeExpectedNote((event) => {
      const pieceId = noteToPieceId.current.get(event.note.midiNote);
      if (!pieceId) return;

      setPulsingRings((prev) => new Set(prev).add(pieceId));

      setTimeout(() => {
        setPulsingRings((prev) => {
          const next = new Set(prev);
          next.delete(pieceId);
          return next;
        });
      }, PULSE_DURATION_MS);
    });

    return unsubscribe;
  }, []);

  // Listen for grade results from the grader
  useEffect(() => {
    const unsubscribe = subscribeGrade((result) => {
      const { pieceId, grade } = result;

      setGradeFlashes((prev) => ({
        ...prev,
        [pieceId]: { grade, shaking: grade === 'miss' },
      }));

      const timeout = setTimeout(() => {
        setGradeFlashes((prev) => {
          const next = { ...prev };
          delete next[pieceId];
          return next;
        });
      }, FLASH_DURATION_MS);

      return () => clearTimeout(timeout);
    });

    return unsubscribe;
  }, []);

  if (!kit) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        No kit loaded: {activeKitModelName}
      </div>
    );
  }

  // Compute viewBox from piece positions so everything fits
  const padding = 40;
  const xs = kit.pieces.map((p) => p.x);
  const ys = kit.pieces.map((p) => p.y);
  const sizes = kit.pieces.map((p) => p.size);
  const minX = Math.min(...xs.map((x, i) => x - (sizes[i] ?? 0)));
  const maxX = Math.max(...xs.map((x, i) => x + (sizes[i] ?? 0)));
  const minY = Math.min(...ys.map((y, i) => y - (sizes[i] ?? 0)));
  const maxY = Math.max(...ys.map((y, i) => y + (sizes[i] ?? 0)));
  const viewBox = `${minX - padding} ${minY - padding} ${maxX - minX + padding * 2} ${maxY - minY + padding * 2}`;

  return (
    <div className="w-full h-full bg-gray-900 rounded-lg overflow-hidden">
      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full"
      >
        {kit.pieces.map((piece) => {
          const flash = gradeFlashes[piece.id];
          const fillColor = flash ? GRADE_COLORS[flash.grade] : DEFAULT_COLOR;
          const isPulsing = pulsingRings.has(piece.id);
          return (
            <g
              key={piece.id}
              className={flash?.shaking ? 'animate-[shake_150ms_ease-in-out]' : undefined}
            >
              {isPulsing && (
                <circle
                  cx={piece.x}
                  cy={piece.y}
                  r={piece.size + 8}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  className="animate-[pulse-ring_300ms_ease-in-out]"
                />
              )}
              <circle
                cx={piece.x}
                cy={piece.y}
                r={piece.size}
                fill={fillColor}
              />
              <text
                x={piece.x}
                y={piece.y + piece.size + 16}
                textAnchor="middle"
                fill="#e5e7eb"
                fontSize={12}
              >
                {piece.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
