/**
 * useMidi.ts
 *
 * React bridge to the midi-input engine module.
 * Manages MIDI initialization state and streams raw events to subscribers.
 */

import { useEffect, useState, useCallback } from 'react';
import {
  initMidi,
  subscribeMidi,
  getMidiAccess,
  getSelectedInput,
  type RawMidiEvent,
} from '../engine/midi-input';
import { useMidiStore } from '../store/midiStore';

export type MidiState =
  | { status: 'idle' }
  | { status: 'initializing' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string }
  | { status: 'ready'; deviceName: string | null };

export interface MidiContextValue {
  state: MidiState;
  devices: { name: string; id: string }[];
  refreshDevices: () => void;
}

export function useMidi(): MidiContextValue {
  const [state, setState] = useState<MidiState>({ status: 'idle' });
  const addRawEvent = useMidiStore((s) => s.addRawEvent);
  const [devices, setDevices] = useState<{ name: string; id: string }[]>([]);

  const refreshDevices = useCallback(() => {
    const access = getMidiAccess();
    if (!access) return;
    setDevices(
      Array.from(access.inputs.values()).map((i: MIDIInput) => ({
        name: i.name ?? 'Unknown',
        id: i.id,
      })),
    );
  }, []);

  useEffect(() => {
    setState({ status: 'initializing' });

    let unsubscribe: (() => void) | undefined;

    initMidi(false).then((result) => {
      if (!result.ok) {
        if (result.error.includes('not supported')) {
          setState({ status: 'unsupported' });
        } else {
          setState({ status: 'error', message: result.error });
        }
        return;
      }

      const deviceName = getSelectedInput()?.name ?? null;
      setState({ status: 'ready', deviceName });
      refreshDevices();

      unsubscribe = subscribeMidi((event: RawMidiEvent) => {
        addRawEvent(event);
      });
    });

    return () => {
      unsubscribe?.();
    };
  }, [refreshDevices]);

  return { state, devices, refreshDevices };
}
