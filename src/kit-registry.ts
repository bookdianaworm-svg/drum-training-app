import type { DrumKitConfig } from './drumkit-schema';
import { alesisNitroMesh } from './kits/alesis-nitro-mesh';

/** All registered drum kits, keyed by modelName. */
const REGISTRY: Record<string, DrumKitConfig> = {
  [alesisNitroMesh.modelName]: alesisNitroMesh,
};

export function getAllDrumKits(): DrumKitConfig[] {
  return Object.values(REGISTRY);
}

export function getDrumKit(modelName: string): DrumKitConfig | undefined {
  return REGISTRY[modelName];
}

export function registerDrumKit(kit: DrumKitConfig): void {
  if (REGISTRY[kit.modelName]) {
    throw new Error(`A kit with modelName "${kit.modelName}" is already registered.`);
  }
  REGISTRY[kit.modelName] = kit;
}
