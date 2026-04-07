/**
 * grader.ts
 *
 * Scores incoming MIDI note events against expected notes from the pattern engine.
 * Maintains a queue of expected notes, matches live noteOn events to queued notes
 * within a ±90ms window, and emits grade results.
 */

import type { ExpectedNoteEvent, NoteEvent } from './pattern-engine';
import { subscribeMidi, type RawMidiEvent } from './midi-input';
import { subscribe as subscribePattern } from './pattern-engine';

export type Grade = 'perfect' | 'good' | 'miss';

export interface GradeResult {
  pieceId: string;
  deltaMs: number;
  grade: Grade;
  timestamp: number;
}

export interface QueuedNote {
  note: NoteEvent;
  pieceId: string;
  /** Absolute performance.now() at which this note is expected */
  expectedTime: number;
}

type GradeResultHandler = (result: GradeResult) => void;

const PERFECT_WINDOW_MS = 40;
const MATCH_WINDOW_MS = 90;

let gradeHandlers: GradeResultHandler[] = [];
let noteQueue: QueuedNote[] = [];
let latencyOffsetMs = 0;
let startTime = 0;

/**
 * Register a handler for grade result events.
 * Returns an unsubscribe function.
 */
export function subscribeGrade(handler: GradeResultHandler): () => void {
  gradeHandlers.push(handler);
  return () => {
    gradeHandlers = gradeHandlers.filter((h) => h !== handler);
  };
}

function emitGrade(result: GradeResult): void {
  gradeHandlers.forEach((h) => h(result));
}

/**
 * Set the pattern start time (performance.now() at playback start).
 * Must be called before starting to grade.
 */
export function setPatternStartTime(t: number): void {
  startTime = t;
}

/**
 * Set a latency offset in ms to correct for device/input latency.
 * Positive values shift the live timestamp later (the note happened earlier).
 * This is applied before grading: effectiveTime = timestamp - latencyOffsetMs.
 */
export function setLatencyOffset(ms: number): void {
  latencyOffsetMs = ms;
}

/**
 * Get the current latency offset.
 */
export function getLatencyOffset(): number {
  return latencyOffsetMs;
}

/**
 * Find and remove the closest queued note matching the given midiNote
 * within the match window, returning the delta in ms.
 */
function matchQueuedNote(midiNote: number, liveElapsedMs: number): { queuedNote: QueuedNote; deltaMs: number } | null {
  let closest: QueuedNote | null = null;
  let closestDeltaMs: number | null = null;

  for (const qn of noteQueue) {
    if (qn.note.midiNote !== midiNote) continue;

    const deltaMs = liveElapsedMs - qn.note.timeMs;
    if (Math.abs(deltaMs) > MATCH_WINDOW_MS) continue;

    if (closestDeltaMs === null || Math.abs(deltaMs) < Math.abs(closestDeltaMs)) {
      closest = qn;
      closestDeltaMs = deltaMs;
    }
  }

  if (!closest || closestDeltaMs === null) return null;

  // Remove the matched note from the queue
  noteQueue = noteQueue.filter((qn) => qn !== closest);
  return { queuedNote: closest, deltaMs: closestDeltaMs };
}

/**
 * Score a matched note based on absolute timing delta.
 */
function scoreHit(deltaMs: number): Grade {
  const abs = Math.abs(deltaMs);
  if (abs <= PERFECT_WINDOW_MS) return 'perfect';
  return 'good';
}

/**
 * Handle a live noteOn event from MIDI input.
 */
function handleMidiEvent(event: RawMidiEvent): void {
  if (event.type !== 'noteOn') return;

  // Convert timestamp to elapsed time since pattern start, then apply latency correction
  const liveElapsedMs = (event.timestamp - startTime) - latencyOffsetMs;

  const match = matchQueuedNote(event.note, liveElapsedMs);

  if (match) {
    const grade = scoreHit(match.deltaMs);
    emitGrade({
      pieceId: match.queuedNote.pieceId,
      deltaMs: match.deltaMs,
      grade,
      timestamp: event.timestamp,
    });
  } else {
    // No queued note matched — it's a miss (extra hit not in pattern)
    emitGrade({
      pieceId: 'unknown',
      deltaMs: 0,
      grade: 'miss',
      timestamp: event.timestamp,
    });
  }
}

/**
 * Handle an expected note event from the pattern engine.
 * Adds the note to the queue for later matching.
 */
function handlePatternEvent(pieceIdForNote: string): (event: ExpectedNoteEvent) => void {
  return (event) => {
    noteQueue.push({
      note: event.note,
      pieceId: pieceIdForNote,
      expectedTime: startTime + event.note.timeMs,
    });
  };
}

// Store pattern unsubscribe functions for cleanup
let patternUnsubscribers: (() => void)[] = [];

/**
 * Remove notes from the queue that have timed out (no matching live hit within MATCH_WINDOW_MS).
 * Emits a 'miss' grade for each stale note and removes it from the queue.
 */
export function pruneStaleNotes(nowMs: number): void {
  const staleNotes: QueuedNote[] = [];
  noteQueue = noteQueue.filter((qn) => {
    const age = nowMs - qn.expectedTime;
    if (age > MATCH_WINDOW_MS) {
      staleNotes.push(qn);
      return false;
    }
    return true;
  });

  for (const qn of staleNotes) {
    emitGrade({
      pieceId: qn.pieceId,
      deltaMs: qn.note.timeMs - (nowMs - startTime),
      grade: 'miss',
      timestamp: nowMs,
    });
  }
}

/**
 * Get the current queue depth (for debugging/metrics).
 */
export function getQueueDepth(): number {
  return noteQueue.length;
}

/**
 * Clear all queued notes and reset state.
 */
export function clearQueue(): void {
  noteQueue = [];
}

/**
 * Start the grader: subscribe to MIDI events.
 * Returns an unsubscribe function.
 */
export function start(): () => void {
  const unsubMidi = subscribeMidi(handleMidiEvent);
  return () => {
    unsubMidi();
    patternUnsubscribers.forEach((unsub) => unsub());
    patternUnsubscribers = [];
    noteQueue = [];
  };
}

/**
 * Subscribe to expected notes for a given pieceId.
 * When notes for that piece arrive from the pattern engine, they are queued.
 * Returns an unsubscribe function.
 */
export function subscribeToPiece(pieceIdForNote: string): () => void {
  const unsub = subscribePattern(handlePatternEvent(pieceIdForNote));
  patternUnsubscribers.push(unsub);
  return unsub;
}
