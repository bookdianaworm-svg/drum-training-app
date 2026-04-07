/**
 * KitBuilder.tsx
 *
 * Interactive drum kit canvas for building and editing kit configurations.
 * Works on a local copy — changes are NOT written to the live registry.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { DrumKitConfig, DrumPiece, DrumPieceId } from '../../drumkit-schema';
import { useMidiStore } from '../../store/midiStore';

interface EditState {
  pieceId: DrumPieceId;
  label: string;
  midiNotes: string;
  size: number;
}

interface Props {
  /** Initial kit to load; defaults to a minimal empty kit */
  initialKit?: DrumKitConfig;
}

/** Generate a short unique ID */
function generateId(): DrumPieceId {
  return Math.random().toString(36).slice(2, 10);
}

export default function KitBuilder({ initialKit }: Props) {
  // Local kit state — independent of the registry
  const [pieces, setPieces] = useState<DrumPiece[]>(
    initialKit?.pieces ?? [
      { id: generateId(), label: 'Kick', midiNotes: [36], x: 400, y: 280, size: 60 },
      { id: generateId(), label: 'Snare', midiNotes: [38], x: 300, y: 200, size: 50 },
    ],
  );

  // Currently selected piece
  const [selectedId, setSelectedId] = useState<DrumPieceId | null>(null);

  // Inline edit state
  const [edit, setEdit] = useState<EditState | null>(null);

  // MIDI listening mode — when true, next noteOn assigns to selected piece
  const [listeningForMidi, setListeningForMidi] = useState(false);

  // Drag state
  const draggingId = useRef<DrumPieceId | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  // Subscribe to MIDI store to capture noteOn in listening mode
  useEffect(() => {
    if (!listeningForMidi || !selectedId) return;

    const unsubscribe = useMidiStore.subscribe((state) => {
      const last = state.rawEvents[state.rawEvents.length - 1];
      if (last?.type === 'noteOn') {
        // Assign the first MIDI note to the selected piece
        setPieces((prev) =>
          prev.map((p) =>
            p.id === selectedId ? { ...p, midiNotes: [last.note] } : p,
          ),
        );
        setListeningForMidi(false);
        // Sync edit panel if open
        setEdit((e) =>
          e?.pieceId === selectedId
            ? { ...e, midiNotes: String(last.note) }
            : e,
        );
      }
    });

    return unsubscribe;
  }, [listeningForMidi, selectedId]);

  const selectedPiece = pieces.find((p) => p.id === selectedId) ?? null;

  // --- Canvas pointer events ---

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const target = e.target as SVGElement;
      const pieceId = target.closest('[data-piece-id]')?.getAttribute('data-piece-id');

      if (!pieceId) {
        // Clicked on empty canvas — deselect
        setSelectedId(null);
        setEdit(null);
        return;
      }

      setSelectedId(pieceId);
      const piece = pieces.find((p) => p.id === pieceId);
      if (piece) {
        setEdit({
          pieceId,
          label: piece.label,
          midiNotes: piece.midiNotes.join(', '),
          size: piece.size,
        });

        // Start drag
        const svgRect = e.currentTarget.getBoundingClientRect();
        const svgX = (e.clientX - svgRect.left) * (800 / svgRect.width);
        const svgY = (e.clientY - svgRect.top) * (600 / svgRect.height);
        draggingId.current = pieceId;
        dragOffset.current = {
          x: svgX - piece.x,
          y: svgY - piece.y,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    },
    [pieces],
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!draggingId.current) return;

      const svgRect = e.currentTarget.getBoundingClientRect();
      const svgX = (e.clientX - svgRect.left) * (800 / svgRect.width);
      const svgY = (e.clientY - svgRect.top) * (600 / svgRect.height);

      setPieces((prev) =>
        prev.map((p) =>
          p.id === draggingId.current
            ? { ...p, x: svgX - dragOffset.current.x, y: svgY - dragOffset.current.y }
            : p,
        ),
      );
    },
    [],
  );

  const handleCanvasPointerUp = useCallback(() => {
    draggingId.current = null;
  }, []);

  // --- Edit panel handlers ---

  const handleLabelChange = (value: string) => {
    setEdit((e) => (e ? { ...e, label: value } : null));
  };

  const handleMidiNotesChange = (value: string) => {
    setEdit((e) => (e ? { ...e, midiNotes: value } : null));
  };

  const handleSizeChange = (value: number) => {
    setEdit((e) => (e ? { ...e, size: value } : null));
  };

  const applyEdit = () => {
    if (!edit) return;
    setPieces((prev) =>
      prev.map((p) =>
        p.id === edit.pieceId
          ? {
              ...p,
              label: edit.label,
              midiNotes: edit.midiNotes
                .split(',')
                .map((s) => parseInt(s.trim(), 10))
                .filter((n) => !isNaN(n) && n >= 0 && n <= 127),
              size: Math.max(10, Math.min(200, edit.size)),
            }
          : p,
      ),
    );
  };

  // --- Add / Remove ---

  const handleAddPiece = () => {
    const id = generateId();
    const newPiece: DrumPiece = {
      id,
      label: 'New Piece',
      midiNotes: [0],
      x: 200 + Math.random() * 400,
      y: 150 + Math.random() * 300,
      size: 45,
    };
    setPieces((prev) => [...prev, newPiece]);
    setSelectedId(id);
    setEdit({
      pieceId: id,
      label: newPiece.label,
      midiNotes: newPiece.midiNotes.join(', '),
      size: newPiece.size,
    });
  };

  const handleRemovePiece = () => {
    if (!selectedId) return;
    setPieces((prev) => prev.filter((p) => p.id !== selectedId));
    setSelectedId(null);
    setEdit(null);
  };

  // --- Assign MIDI ---

  const handleAssignMidi = () => {
    if (!selectedId) return;
    setListeningForMidi(true);
  };

  // --- Export / Import ---

  const handleExport = () => {
    const config: DrumKitConfig = {
      modelName: 'custom-kit',
      displayName: 'Custom Kit',
      manufacturer: 'User',
      pieces,
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'drum-kit.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as DrumKitConfig;
        // Validate shape
        if (
          typeof parsed !== 'object' ||
          !Array.isArray(parsed.pieces) ||
          !parsed.pieces.every(
            (p) =>
              typeof p.id === 'string' &&
              typeof p.label === 'string' &&
              Array.isArray(p.midiNotes) &&
              typeof p.x === 'number' &&
              typeof p.y === 'number' &&
              typeof p.size === 'number',
          )
        ) {
          alert('Invalid drum kit JSON — missing required fields.');
          return;
        }
        setPieces(parsed.pieces);
        setSelectedId(null);
        setEdit(null);
      } catch {
        alert('Failed to parse JSON file.');
      }
    };
    input.click();
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 text-white">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-zinc-800 border-b border-zinc-700">
        <button
          onClick={handleAddPiece}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-sm font-medium"
        >
          + Add Piece
        </button>

        <button
          onClick={handleRemovePiece}
          disabled={!selectedId}
          className="px-3 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed rounded text-sm font-medium"
        >
          Remove Piece
        </button>

        <button
          onClick={handleAssignMidi}
          disabled={!selectedId}
          className={`px-3 py-1.5 rounded text-sm font-medium ${
            listeningForMidi
              ? 'bg-yellow-500 text-black animate-pulse'
              : 'bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          {listeningForMidi ? 'Listening…' : 'Assign MIDI'}
        </button>

        <div className="flex-1" />

        <button
          onClick={handleImport}
          className="px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 rounded text-sm font-medium"
        >
          Import
        </button>

        <button
          onClick={handleExport}
          className="px-3 py-1.5 bg-green-600 hover:bg-green-500 rounded text-sm font-medium"
        >
          Export
        </button>
      </div>

      {/* Listening banner */}
      {listeningForMidi && (
        <div className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-black text-sm font-medium">
          <span className="inline-block w-2 h-2 bg-yellow-300 rounded-full animate-pulse" />
          Waiting for MIDI note… (press a drum pad)
          <button
            onClick={() => setListeningForMidi(false)}
            className="ml-auto underline hover:no-underline"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {/* SVG Canvas */}
        <div className="flex-1 p-4 overflow-auto">
          <svg
            width="800"
            height="600"
            viewBox="0 0 800 600"
            className="bg-zinc-950 rounded-xl border border-zinc-800 select-none"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            style={{ touchAction: 'none' }}
          >
            {/* Grid dots */}
            {Array.from({ length: 40 }, (_, i) =>
              Array.from({ length: 30 }, (_, j) => (
                <circle
                  key={`${i}-${j}`}
                  cx={i * 20 + 10}
                  cy={j * 20 + 10}
                  r={1}
                  fill="#27272a"
                />
              )),
            )}

            {/* Drum pieces */}
            {pieces.map((piece) => {
              const isSelected = piece.id === selectedId;
              return (
                <g key={piece.id} data-piece-id={piece.id}>
                  {/* Selection ring */}
                  {isSelected && (
                    <circle
                      cx={piece.x}
                      cy={piece.y}
                      r={piece.size + 8}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      pointerEvents="none"
                    />
                  )}
                  {/* Piece body */}
                  <circle
                    cx={piece.x}
                    cy={piece.y}
                    r={piece.size}
                    fill={isSelected ? '#1d4ed8' : '#374151'}
                    stroke={isSelected ? '#60a5fa' : '#6b7280'}
                    strokeWidth={2}
                    style={{ cursor: 'grab' }}
                  />
                  {/* Label */}
                  <text
                    x={piece.x}
                    y={piece.y - piece.size - 6}
                    textAnchor="middle"
                    fill="#d1d5db"
                    fontSize={12}
                    pointerEvents="none"
                  >
                    {piece.label}
                  </text>
                  {/* MIDI notes */}
                  <text
                    x={piece.x}
                    y={piece.y + 4}
                    textAnchor="middle"
                    fill="#9ca3af"
                    fontSize={11}
                    pointerEvents="none"
                  >
                    {piece.midiNotes.join(', ')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Edit panel */}
        {selectedPiece && edit && (
          <div className="w-72 bg-zinc-800 border-l border-zinc-700 p-4 flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-zinc-100">Edit Piece</h2>

            {/* Label */}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-400">Label</label>
              <input
                type="text"
                value={edit.label}
                onChange={(e) => handleLabelChange(e.target.value)}
                onBlur={applyEdit}
                className="px-3 py-2 bg-zinc-900 border border-zinc-600 rounded text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* MIDI Notes */}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-400">MIDI Notes (comma-separated)</label>
              <input
                type="text"
                value={edit.midiNotes}
                onChange={(e) => handleMidiNotesChange(e.target.value)}
                onBlur={applyEdit}
                placeholder="36, 38, 42"
                className="px-3 py-2 bg-zinc-900 border border-zinc-600 rounded text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Size */}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-400">Size (radius)</label>
              <input
                type="number"
                value={edit.size}
                onChange={(e) => handleSizeChange(Number(e.target.value))}
                onBlur={applyEdit}
                min={10}
                max={200}
                className="px-3 py-2 bg-zinc-900 border border-zinc-600 rounded text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Position (read-only) */}
            <div className="flex flex-col gap-1">
              <label className="text-sm text-zinc-400">Position</label>
              <div className="flex gap-2 text-sm text-zinc-300">
                <span>x: {Math.round(selectedPiece.x)}</span>
                <span>y: {Math.round(selectedPiece.y)}</span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">Drag on canvas to reposition.</p>
            </div>

            {/* Apply button */}
            <button
              onClick={applyEdit}
              className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded text-sm font-medium"
            >
              Apply
            </button>
          </div>
        )}
      </div>
    </div>
  );
}