/**
 * midi-input.ts
 *
 * Low-level Web MIDI API wrapper.
 * Subscribes to MIDI input on Channel 10 and emits raw note events.
 */

export interface RawMidiEvent {
  type: 'noteOn' | 'noteOff';
  note: number;
  velocity: number;
  timestamp: number;
}

type MidiEventHandler = (event: RawMidiEvent) => void;

let handlers: MidiEventHandler[] = [];
let midiAccess: MIDIAccess | null = null;
let selectedInput: MIDIInput | null = null;

function isChannel10(message: Uint8Array): boolean {
  // Status byte: channel is in lower nibble (0–15), Channel 10 = 9
  // Note on status = 0x90–0x9F, Note off = 0x80–0x8F
  const status = message[0] ?? 0;
  const channel = status & 0x0f;
  return channel === 9;
}

function handleMidiMessage(event: MIDIMessageEvent): void {
  const message = event.data;
  if (!message || message.length < 3) return;
  if (!isChannel10(message)) return;

  const status = message[0] ?? 0;
  const note = message[1] ?? 0;
  const velocity = message[2] ?? 0;

  // Note on (status 0x90–0x9F) with velocity > 0
  // Note off (status 0x80–0x8F) OR note on with velocity 0
  const isNoteOn = (status & 0xf0) === 0x90 && velocity > 0;
  const isNoteOff = (status & 0xf0) === 0x80 || (status & 0xf0) === 0x90 && velocity === 0;

  if (isNoteOn) {
    emit({ type: 'noteOn', note, velocity, timestamp: event.timeStamp });
  } else if (isNoteOff) {
    emit({ type: 'noteOff', note, velocity: 0, timestamp: event.timeStamp });
  }
}

function emit(event: RawMidiEvent): void {
  handlers.forEach((h) => h(event));
}

export function subscribeMidi(handler: MidiEventHandler): () => void {
  handlers.push(handler);
  return () => {
    handlers = handlers.filter((h) => h !== handler);
  };
}

export function getMidiAccess(): MIDIAccess | null {
  return midiAccess;
}

export async function initMidi(sysex = false): Promise<{ ok: true; access: MIDIAccess } | { ok: false; error: string }> {
  if (!navigator.requestMIDIAccess) {
    return { ok: false, error: 'Web MIDI API is not supported in this browser.' };
  }

  try {
    const access = await navigator.requestMIDIAccess({ sysex });
    midiAccess = access;

    // Auto-select the first input if none selected
    if (!selectedInput) {
      const inputs = Array.from(access.inputs.values());
      const first = inputs[0];
      if (first) {
        selectInput(first);
      }
    }

    // Listen for device connect/disconnect
    access.onstatechange = () => {
      const inputs = Array.from(access.inputs.values());
      if (selectedInput && !inputs.includes(selectedInput)) {
        // Selected input was disconnected
        selectedInput = null;
        const first = inputs[0];
        if (first) {
          selectInput(first);
        }
      }
    };

    return { ok: true, access };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export function selectInput(input: MIDIInput): void {
  if (selectedInput) {
    selectedInput.onmidimessage = null;
  }
  selectedInput = input;
  input.onmidimessage = handleMidiMessage;
}

export function getSelectedInput(): MIDIInput | null {
  return selectedInput;
}
