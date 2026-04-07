/**
 * CalibrationWizard.tsx
 *
 * Calibrates input latency by:
 * 1. Playing a 60 BPM metronome (Web Audio API sine wave)
 * 2. Recording 8 snare hits via MIDI
 * 3. Computing delta between expected beat times and actual hit times
 * 4. Storing average delta as latencyOffsetMs in Zustand
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useMidiStore } from '../../store/midiStore';
import { subscribeMidi, type RawMidiEvent } from '../../engine/midi-input';

const BPM = 60;
const BEAT_INTERVAL_MS = (60 / BPM) * 1000; // 1000ms per beat
const TARGET_HITS = 8;

// Snare MIDI note (GM standard)
const SNARE_NOTE = 38;

type Phase = 'idle' | 'countdown' | 'listening' | 'result' | 'error';

interface HitRecord {
  expectedTime: number;
  actualTime: number;
  deltaMs: number;
}

export function CalibrationWizard() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [countdown, setCountdown] = useState(3);
  const [hitCount, setHitCount] = useState(0);
  const [hits, setHits] = useState<HitRecord[]>([]);
  const [avgDelta, setAvgDelta] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const beatStartTimeRef = useRef<number>(0);
  const nextBeatTimeRef = useRef<number>(0);
  const beatIndexRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const hitSetRef = useRef<Set<number>>(new Set());

  const setLatencyOffset = useMidiStore((s) => s.setLatencyOffset);

  // Clean up audio context and subscriptions
  const cleanup = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    hitSetRef.current.clear();
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  // Play a single metronome click using Web Audio API sine wave
  const playClick = useCallback((ctx: AudioContext, time: number) => {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, time); // A5 note

    gainNode.gain.setValueAtTime(0, time);
    gainNode.gain.linearRampToValueAtTime(0.3, time + 0.005);
    gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    oscillator.start(time);
    oscillator.stop(time + 0.05);
  }, []);

  // Animation loop to schedule beats ahead of time
  const startMetronome = useCallback((ctx: AudioContext, onBeat: (beatIndex: number, time: number) => void) => {
    const scheduleAhead = 0.1; // seconds

    const scheduler = () => {
      while (nextBeatTimeRef.current < ctx.currentTime + scheduleAhead) {
        const beatIndex = beatIndexRef.current;
        const time = nextBeatTimeRef.current;

        playClick(ctx, time);
        onBeat(beatIndex, time);

        nextBeatTimeRef.current += BEAT_INTERVAL_MS / 1000;
        beatIndexRef.current += 1;
      }
      animationFrameRef.current = requestAnimationFrame(scheduler);
    };

    scheduler();
  }, [playClick]);

  // Handle incoming MIDI events
  const handleMidiEvent = useCallback((event: RawMidiEvent) => {
    if (phase !== 'listening') return;
    if (event.type !== 'noteOn') return;
    if (event.note !== SNARE_NOTE) return;

    // Avoid double-triggering on the same beat
    if (hitSetRef.current.has(beatIndexRef.current)) return;
    hitSetRef.current.add(beatIndexRef.current);

    const now = performance.now();
    const expectedTime = beatStartTimeRef.current + beatIndexRef.current * BEAT_INTERVAL_MS;
    const actualTime = now;
    const deltaMs = actualTime - expectedTime;

    setHits((prev) => {
      const next = [...prev, { expectedTime, actualTime, deltaMs }];
      return next;
    });
    setHitCount((c) => c + 1);
  }, [phase]);

  // Start the calibration process
  const startCalibration = useCallback(async () => {
    cleanup();
    setPhase('countdown');
    setCountdown(3);
    setHitCount(0);
    setHits([]);
    setAvgDelta(null);
    setError(null);

    // Countdown
    for (let i = 3; i > 0; i--) {
      setCountdown(i);
      await new Promise((r) => setTimeout(r, 1000));
    }

    // Initialize audio context
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;

    // Resume audio context (required for some browsers)
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Subscribe to MIDI events
    unsubscribeRef.current = subscribeMidi(handleMidiEvent);

    // Start listening phase
    setPhase('listening');
    beatStartTimeRef.current = performance.now();
    beatIndexRef.current = 0;
    nextBeatTimeRef.current = ctx.currentTime;

    // Handle each beat: only record expected times, don't auto-stop
    startMetronome(ctx, (_beatIndex, _time) => {
      // Nothing needed here; MIDI events handle the actual recording
    });

    // Auto-complete after enough hits
  }, [cleanup, handleMidiEvent, startMetronome]);

  // Check for completion when we have enough hits
  useEffect(() => {
    if (phase !== 'listening') return;

    if (hitCount >= TARGET_HITS) {
      // Calculate average delta
      const total = hits.reduce((sum, h) => sum + h.deltaMs, 0);
      const avg = total / hits.length;
      const rounded = Math.round(avg);

      setAvgDelta(rounded);
      setLatencyOffset(rounded);
      setPhase('result');
      cleanup();
    }
  }, [hitCount, hits, phase, setLatencyOffset, cleanup]);

  // Timeout after 15 seconds of listening with no hits
  useEffect(() => {
    if (phase !== 'listening') return;

    const timeout = setTimeout(() => {
      if (hitCount === 0) {
        setError('No snare hits detected. Make sure your drum kit is connected and try again.');
        setPhase('error');
        cleanup();
      }
    }, 15000);

    return () => clearTimeout(timeout);
  }, [phase, hitCount, cleanup]);

  if (phase === 'idle' || phase === 'error') {
    return (
      <div className="flex flex-col items-center gap-6 p-8">
        <div className="text-5xl">🥁</div>
        <h2 className="text-2xl font-bold text-white">Latency Calibration</h2>
        <p className="text-zinc-400 text-center max-w-sm">
          We'll play a 60 BPM metronome. Hit your snare drum 8 times on the beat.
          This measures your input latency so we can score you accurately.
        </p>
        {error ? (
          <div className="text-red-400 text-center text-sm mb-2">{error}</div>
        ) : null}
        <button
          onClick={startCalibration}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg transition-colors"
        >
          Start Calibration
        </button>
      </div>
    );
  }

  if (phase === 'countdown') {
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <div className="text-6xl font-bold text-white">{countdown}</div>
        <p className="text-zinc-400">Get ready...</p>
      </div>
    );
  }

  if (phase === 'listening') {
    const beatsRemaining = TARGET_HITS - hitCount;
    return (
      <div className="flex flex-col items-center gap-6 p-8">
        <div className="relative w-32 h-32 flex items-center justify-center">
          {/* Pulsing circle */}
          <div
            className="absolute inset-0 rounded-full bg-blue-600 opacity-20 animate-ping"
            style={{ animationDuration: '1s' }}
          />
          <div className="absolute inset-2 rounded-full bg-blue-600 opacity-40" />
          <div className="relative flex flex-col items-center">
            <span className="text-4xl font-bold text-white">{hitCount}</span>
            <span className="text-xs text-zinc-300">/ {TARGET_HITS}</span>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-white">Hit the Snare!</h2>
        <p className="text-zinc-400 text-sm">
          Play along with the metronome at 60 BPM
        </p>

        <div className="w-64 h-2 bg-zinc-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 transition-all duration-150"
            style={{ width: `${(hitCount / TARGET_HITS) * 100}%` }}
          />
        </div>

        <p className="text-zinc-500 text-sm">{beatsRemaining} beats remaining</p>
      </div>
    );
  }

  if (phase === 'result') {
    const sign = avgDelta! >= 0 ? '+' : '';
    return (
      <div className="flex flex-col items-center gap-6 p-8">
        <div className="text-5xl">✓</div>
        <h2 className="text-2xl font-bold text-white">Calibration Complete</h2>
        <div className="text-center">
          <p className="text-4xl font-mono font-bold text-blue-400">
            {sign}{avgDelta}ms
          </p>
          <p className="text-zinc-400 mt-2">Your latency offset is {sign}{avgDelta}ms. Applied to scoring.</p>
        </div>
        <div className="text-zinc-500 text-xs mt-2">
          {TARGET_HITS} hits averaged
        </div>
      </div>
    );
  }

  return null;
}
