/**
 * pattern-engine.ts
 *
 * Loads a MIDI file, extracts Channel 10 (drum) notes,
 * and runs a RAF loop that emits 'expectedNote' events
 * for notes within a configurable look-ahead window.
 */

import type { Midi } from '@tonejs/midi';

export interface NoteEvent {
  timeMs: number;
  midiNote: number;
}

export interface ExpectedNoteEvent {
  note: NoteEvent;
  lookAheadMs: number;
}

type PatternEventHandler = (event: ExpectedNoteEvent) => void;

const DEFAULT_LOOK_AHEAD_MS = 300;

let handlers: PatternEventHandler[] = [];
let rafId: number | null = null;
let startTime: number | null = null;
let notes: NoteEvent[] = [];
let noteIndex = 0;
let multiplier = 1;

function emit(event: ExpectedNoteEvent): void {
  handlers.forEach((h) => h(event));
}

function tick(): void {
  if (startTime === null) return;

  const elapsed = (performance.now() - startTime) * multiplier;
  const windowEnd = elapsed + DEFAULT_LOOK_AHEAD_MS;

  // Advance noteIndex to include all notes that fall within the look-ahead window
  while (noteIndex < notes.length) {
    const note = notes[noteIndex];
    if (!note || note.timeMs > windowEnd) break;
    emit({ note, lookAheadMs: DEFAULT_LOOK_AHEAD_MS });
    noteIndex++;
  }

  rafId = requestAnimationFrame(tick);
}

/**
 * Load a parsed Midi object and extract Channel 10 notes into a sorted event array.
 */
export function loadMidi(midi: Midi): void {
  const extracted: NoteEvent[] = [];

  for (const track of midi.tracks) {
    for (const note of track.notes) {
      // Channel 10 is the drums channel (index 9 in the MIDI channels array)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((note as unknown as { channel?: number }).channel === 9) {
        extracted.push({
          timeMs: note.time * 1000,
          midiNote: note.midi,
        });
      }
    }
  }

  // Sort by time ascending
  extracted.sort((a, b) => a.timeMs - b.timeMs);
  notes = extracted;
  noteIndex = 0;
}

/**
 * Start the RAF loop from the current note index.
 */
export function start(): void {
  if (rafId !== null) return;
  startTime = performance.now();
  rafId = requestAnimationFrame(tick);
}

/**
 * Stop the RAF loop.
 */
export function stop(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

/**
 * Reset playback state: clear notes, reset index, stop loop.
 */
export function reset(): void {
  stop();
  notes = [];
  noteIndex = 0;
  startTime = null;
}

/**
 * Set BPM multiplier for slow-down mode (e.g., 0.5 = half speed).
 */
export function setMultiplier(m: number): void {
  multiplier = m;
}

/**
 * Subscribe to expectedNote events.
 * Returns an unsubscribe function.
 */
export function subscribe(handler: PatternEventHandler): () => void {
  handlers.push(handler);
  return () => {
    handlers = handlers.filter((h) => h !== handler);
  };
}
