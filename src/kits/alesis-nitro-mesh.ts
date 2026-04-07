import type { DrumKitConfig } from '../drumkit-schema';

export const alesisNitroMesh: DrumKitConfig = {
  modelName: 'alesis-nitro-mesh',
  displayName: 'Alesis Nitro Mesh',
  manufacturer: 'Alesis',
  pieces: [
    // Kick drum — MIDI note 36 (standard GM)
    { id: 'kick', label: 'Kick', midiNotes: [36], x: 400, y: 300, size: 60 },
    // Snare — MIDI note 38 (standard GM)
    { id: 'snare', label: 'Snare', midiNotes: [38], x: 300, y: 220, size: 50 },
    // Hi-hat (closed) — MIDI note 42 (standard GM)
    { id: 'closed-hihat', label: 'Closed Hi-Hat', midiNotes: [42], x: 200, y: 180, size: 40 },
    // Hi-hat (open) — MIDI note 46 (standard GM)
    { id: 'open-hihat', label: 'Open Hi-Hat', midiNotes: [46], x: 140, y: 200, size: 40 },
    // Hi-hat pedal — MIDI note 44 (standard GM)
    { id: 'pedal-hihat', label: 'Pedal Hi-Hat', midiNotes: [44], x: 200, y: 240, size: 35 },
    // Low tom — MIDI note 45 (standard GM)
    { id: 'low-tom', label: 'Low Tom', midiNotes: [45], x: 480, y: 220, size: 45 },
    // Mid tom — MIDI note 47 (standard GM)
    { id: 'mid-tom', label: 'Mid Tom', midiNotes: [47], x: 520, y: 180, size: 45 },
    // High tom — MIDI note 50 (standard GM)
    { id: 'high-tom', label: 'High Tom', midiNotes: [50], x: 560, y: 140, size: 40 },
    // Crash cymbal — MIDI note 49 (standard GM)
    { id: 'crash-cymbal', label: 'Crash Cymbal', midiNotes: [49], x: 140, y: 120, size: 50 },
    // Ride cymbal — MIDI note 51 (standard GM)
    { id: 'ride-cymbal', label: 'Ride Cymbal', midiNotes: [51], x: 80, y: 160, size: 50 },
    // Ride bell — MIDI note 53 (standard GM)
    { id: 'ride-bell', label: 'Ride Bell', midiNotes: [53], x: 60, y: 200, size: 30 },
  ],
};
