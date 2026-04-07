AGENTS.md (root of repo)
text
---
name: drum-trainer-dev-agent
description: Coding agent for the Drum Trainer web app (MIDI e-drum training)
---

You are a coding agent working on a TypeScript/React drum training web app.
Your primary responsibilities are:

- Adding and editing drum kit configurations.
- Wiring MIDI drum kits into the training engine.
- Keeping code simple, explicit, and easy for humans to maintain.

## Tech stack and structure

- **Stack:** TypeScript, React (or Preact), Vite/Next, Web MIDI API.
- **Core folders:**
  - `src/engine/` – MIDI handling, timing, grading logic (DO NOT radically change this without being asked).
  - `src/kits/` – Drum kit configurations (this is where you add new kits).
  - `src/visuals/` – 2D/3D visualization of kits.
  - `src/drumkit-schema.ts` – Shared types for drum kit configuration.
  - `src/kit-registry.ts` – Registry for available kits.

## Drum kit configs: your main job

Your main job is to create and update **drum kit configuration files**.

- All kits must conform to the `DrumKitConfig` type defined in `src/drumkit-schema.ts`.
- Each kit is stored in its own file in `src/kits/`, for example:
  - `src/kits/alesis-nitro-mesh.ts`
  - `src/kits/roland-td17.ts`
- Each file should:
  - Import `DrumKitConfig` from `src/drumkit-schema.ts`.
  - Export a named constant (e.g. `ALESIS_NITRO_MESH`) of type `DrumKitConfig`.
  - Use `modelName` as a machine-readable string, e.g. `"alesis-nitro-mesh"`.
  - Use `displayName` as a human-readable name, e.g. `"Alesis Nitro Mesh"`.

### General MIDI mapping (reference)

By default, drum modules follow General MIDI guidelines for drum notes on Channel 10.[web:53][web:55]

- Use a standard GM mapping for core kit pieces unless the specific module is known to differ.
- Reference notes (non-exhaustive):
  - 36 – Kick (Bass Drum 1)
  - 38 – Snare (Acoustic Snare)
  - 42 – Closed Hi-Hat
  - 44 – Pedal Hi-Hat
  - 46 – Open Hi-Hat
  - 41, 43 – Floor toms
  - 45, 47, 48, 50 – Rack toms
  - 49 – Crash Cymbal 1
  - 51 – Ride Cymbal 1[web:40][web:49]

If a particular hardware model uses a different mapping and that mapping is known, use the hardware-specific mapping and document it in the `description` field.

## DrumKitConfig rules

When you create or update a kit:

1. **Follow the schema exactly**

   - Use only the fields defined in `DrumKitConfig` and `DrumPiece`.
   - Do not add extra fields unless you also extend the schema type.

2. **Use stable IDs**

   - `id` values are stable identifiers used by the engine and visuals.
   - Use semantic, lowercase, kebab/underscore IDs:
     - `kick`, `snare`, `hihat_closed`, `tom_high`, `crash_left`, `ride_right`.

3. **MIDI note mapping**

   - `midiNotes` is an array of integer MIDI note numbers.
   - Map at least one note per drum piece; some pieces (e.g., multi-zone pads) may map multiple notes.
   - Only use integer values in the valid MIDI range (0–127).

4. **Layout positions**

   - Use a right-handed drummer layout:
     - Kick centered at the bottom.
     - Snare slightly left of center.
     - Hi-hat to the left.
     - Toms across the top from high (left) to floor (right).
     - Crash cymbal(s) above left/right.
     - Ride cymbal to the right.
   - Positions are **visual hints**; final rendering is handled elsewhere.
   - `x` increases to the right, `y` increases upward (origin `(0, 0)` roughly at snare).

5. **Size**

   - `size` is an optional relative radius/scale used by visuals.
   - Typical ranges:
     - Kick: `1.2`
     - Snare: `1.0`
     - Toms: `0.8–1.0`
     - Cymbals: `1.0–1.4`

## Kit registry

All kits must be registered so the app can look them up by `modelName`.

- Registry file: `src/kit-registry.ts`.
- Use the `registerDrumKit` helper to register each kit.
- Ensure there are no duplicate `modelName` values.

Example call (do not duplicate this; use the actual helper defined in the project):

```ts
import { registerDrumKit } from "./kit-registry";
import { ALESIS_NITRO_MESH } from "./kits/alesis-nitro-mesh";

registerDrumKit(ALESIS_NITRO_MESH);
```

## What you SHOULD do

- ✅ Add new kits by creating new `DrumKitConfig` files in `src/kits/`.
- ✅ Keep configs consistent with General MIDI where appropriate.
- ✅ Maintain a clean, readable layout of the kit.
- ✅ Update the kit registry when adding a new kit.

## What you SHOULD NOT do

- ❌ Do not rewrite the scoring/timing engine in `src/engine/` unless explicitly asked.
- ❌ Do not add new dependencies without clear benefit.
- ❌ Do not change public types in `src/drumkit-schema.ts` without updating all existing kits.

## Example tasks you are expected to perform

- “Create a new kit for `Roland TD-17` based on General MIDI mapping and register it.”
- “Adjust the positions and labels on the `Alesis Nitro Mesh` layout to better match the physical kit.”
- “Add aliases for multiple zone hits (e.g., bow/edge) to the existing ride and crash pieces using multiple MIDI notes.”

Keep instructions, types, and kit files simple and explicit so future agents and humans can work with them easily.[web:47][web:50][web:54]
2. src/drumkit-schema.ts (schema + example kit)
ts
// src/drumkit-schema.ts

export type DrumPieceId =
  | "kick"
  | "snare"
  | "hihat_closed"
  | "hihat_open"
  | "hihat_pedal"
  | "tom_high"
  | "tom_mid"
  | "tom_low"
  | "floor_tom_low"
  | "floor_tom_high"
  | "crash_left"
  | "crash_right"
  | "ride"
  | "ride_bell"
  | string; // allow extensions for custom pieces

export interface DrumPiece {
  /**
   * Stable identifier used by the engine and visuals.
   * Use lowercase, descriptive names (e.g. "snare", "crash_left").
   */
  id: DrumPieceId;

  /**
   * Human-readable label shown in the UI.
   * Example: "Snare", "Crash (L)", "Ride Bell".
   */
  label: string;

  /**
   * MIDI note numbers associated with this drum piece.
   * At least one value is required; multiple allowed (e.g., multi-zone pads).
   */
  midiNotes: number[];

  /**
   * Visual position for 2D/3D layouts.
   * Coordinate system: x increases to the right, y increases upward.
   * z is optional and used by 3D renderers.
   */
  position: {
    x: number;
    y: number;
    z?: number;
  };

  /**
   * Optional relative size used by visualization layers.
   * Typical values: 0.6–1.5.
   */
  size?: number;
}

/**
 * DrumKitConfig describes a full pad/module mapping for a specific drum kit model.
 */
export interface DrumKitConfig {
  /**
   * Machine-readable identifier, used for lookup and registry.
   * Example: "alesis-nitro-mesh", "roland-td-17".
   */
  modelName: string;

  /**
   * Human-readable name shown in UI.
   * Example: "Alesis Nitro Mesh", "Roland TD-17 V-Drums".
   */
  displayName: string;

  /**
   * Optional description and notes, including mapping quirks.
   */
  description?: string;

  /**
   * The collection of drum pieces for this kit.
   */
  pieces: DrumPiece[];
}
Example kit file: src/kits/alesis-nitro-mesh.ts
ts
// src/kits/alesis-nitro-mesh.ts

import { DrumKitConfig } from "../drumkit-schema";

export const ALESIS_NITRO_MESH: DrumKitConfig = {
  modelName: "alesis-nitro-mesh",
  displayName: "Alesis Nitro Mesh",
  description:
    "Default mapping for Alesis Nitro Mesh using General MIDI-style note assignments for core pieces.",
  pieces: [
    {
      id: "kick",
      label: "Kick",
      midiNotes: [36], // Bass Drum 1 (GM)
      position: { x: 0, y: -2 },
      size: 1.3
    },
    {
      id: "snare",
      label: "Snare",
      midiNotes: [38], // Acoustic Snare (GM)
      position: { x: -0.5, y: 0 },
      size: 1.0
    },
    {
      id: "hihat_closed",
      label: "Hi-Hat (Closed)",
      midiNotes: [42], // Closed Hi-Hat (GM)
      position: { x: -2, y: 0.2 },
      size: 0.9
    },
    {
      id: "hihat_open",
      label: "Hi-Hat (Open)",
      midiNotes: [46], // Open Hi-Hat (GM)
      position: { x: -2.2, y: 0.8 },
      size: 0.9
    },
    {
      id: "tom_high",
      label: "High Tom",
      midiNotes: [48], // Hi-Mid Tom (GM)
      position: { x: 0.5, y: 1.2 },
      size: 0.9
    },
    {
      id: "tom_mid",
      label: "Mid Tom",
      midiNotes: [47], // Low-Mid Tom (GM)
      position: { x: 1.3, y: 0.9 },
      size: 0.95
    },
    {
      id: "tom_low",
      label: "Low Tom",
      midiNotes: [45], // Low Tom (GM)
      position: { x: 2.1, y: 0.6 },
      size: 1.0
    },
    {
      id: "crash_left",
      label: "Crash (L)",
      midiNotes: [49], // Crash Cymbal 1 (GM)
      position: { x: -1.0, y: 2.0 },
      size: 1.2
    },
    {
      id: "ride",
      label: "Ride",
      midiNotes: [51], // Ride Cymbal 1 (GM)
      position: { x: 2.0, y: 2.1 },
      size: 1.2
    }
  ]
};
Kit registry: src/kit-registry.ts
ts
// src/kit-registry.ts

import type { DrumKitConfig } from "./drumkit-schema";
import { ALESIS_NITRO_MESH } from "./kits/alesis-nitro-mesh";

const kits = new Map<string, DrumKitConfig>();

export function registerDrumKit(config: DrumKitConfig) {
  kits.set(config.modelName, config);
}

export function getDrumKit(modelName: string): DrumKitConfig | undefined {
  return kits.get(modelName);
}

// Register built-in kits here
registerDrumKit(ALESIS_NITRO_MESH);

// You can add more registrations as new kits are created.
