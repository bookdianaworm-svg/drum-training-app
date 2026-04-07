/**
 * midiStore.ts
 *
 * Zustand store for global MIDI state.
 * Raw MIDI events flow through here so multiple hooks can subscribe.
 */

import { create } from 'zustand';
import type { RawMidiEvent } from '../engine/midi-input';

interface MidiState {
  rawEvents: RawMidiEvent[];
  activeKitModelName: string;
  latencyOffsetMs: number;

  addRawEvent: (event: RawMidiEvent) => void;
  setActiveKit: (modelName: string) => void;
  setLatencyOffset: (ms: number) => void;
}

export const useMidiStore = create<MidiState>((set) => ({
  rawEvents: [],
  activeKitModelName: 'alesis-nitro-mesh',
  latencyOffsetMs: 0,

  addRawEvent: (event) =>
    set((state) => {
      const next = [...state.rawEvents, event];
      return { rawEvents: next.length > 500 ? next.slice(-500) : next };
    }),

  setActiveKit: (modelName) => set({ activeKitModelName: modelName }),

  setLatencyOffset: (ms) => set({ latencyOffsetMs: ms }),
}));
