/**
 * DrumKitConfig — Root configuration for a drum kit.
 * All drum kit config files must conform to this shape.
 */

/** Unique identifier for a drum piece within a kit. */
export type DrumPieceId = string;

export interface DrumPiece {
  /** Stable ID used in events and state. */
  id: DrumPieceId;
  /** Human-readable label shown in the UI. */
  label: string;
  /**
   * MIDI note numbers that trigger this piece.
   * First element is the primary note for display purposes.
   */
  midiNotes: number[];
  /** Position on the 2D canvas (SVG units). */
  x: number;
  y: number;
  /** Radius of the piece circle (SVG units). */
  size: number;
}

export interface DrumKitConfig {
  /** Unique model name used as the registry key. */
  modelName: string;
  /** Human-readable display name. */
  displayName: string;
  /** Manufacturer name. */
  manufacturer: string;
  /** Drum pieces laid out on the 2D canvas. */
  pieces: DrumPiece[];
}
