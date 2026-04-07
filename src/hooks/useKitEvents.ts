/**
 * useKitEvents.ts
 *
 * Subscribes to raw MIDI events and maps them to DrumPiece hits
 * using the active DrumKitConfig from the kit-registry.
 */

import { useEffect, useState } from 'react';
import { getDrumKit } from '../kit-registry';
import type { DrumPieceId } from '../drumkit-schema';
import { useMidiStore } from '../store/midiStore';

export interface KitEvent {
  pieceId: DrumPieceId;
  velocity: number;
  timestamp: number;
}

export interface KitEventsContextValue {
  events: KitEvent[];
  lastEvent: KitEvent | null;
}

export function useKitEvents(activeKitModelName: string): KitEventsContextValue {
  const [events, setEvents] = useState<KitEvent[]>([]);
  const rawEvents = useMidiStore((s) => s.rawEvents);

  useEffect(() => {
    // Use raw events from the MIDI store and map to kit events
    if (!activeKitModelName) return;

    const kit = getDrumKit(activeKitModelName);
    if (!kit) return;

    // Build a lookup: midiNote -> pieceId
    const noteToPiece = new Map<number, DrumPieceId>();
    for (const piece of kit.pieces) {
      for (const note of piece.midiNotes) {
        noteToPiece.set(note, piece.id);
      }
    }

    const kitEvents: KitEvent[] = [];

    for (const raw of rawEvents) {
      if (raw.type === 'noteOn') {
        const pieceId = noteToPiece.get(raw.note);
        if (pieceId) {
          const kitEvent: KitEvent = {
            pieceId,
            velocity: raw.velocity,
            timestamp: raw.timestamp,
          };
          kitEvents.push(kitEvent);
        }
      }
    }

    if (kitEvents.length > 0) {
      setEvents((prev) => {
        const next = [...prev, ...kitEvents];
        return next.length > 200 ? next.slice(-200) : next;
      });
    }
  }, [rawEvents, activeKitModelName]);

  const lastEvent = events.length > 0 ? (events[events.length - 1] ?? null) : null;

  return { events, lastEvent };
}
