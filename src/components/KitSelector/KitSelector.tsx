import { useMidiStore } from '../../store/midiStore';
import { getAllDrumKits } from '../../kit-registry';

export function KitSelector() {
  const activeKitModelName = useMidiStore((s) => s.activeKitModelName);
  const setActiveKit = useMidiStore((s) => s.setActiveKit);
  const kits = getAllDrumKits();

  return (
    <select
      value={activeKitModelName}
      onChange={(e) => setActiveKit(e.target.value)}
      className="px-3 py-1.5 bg-gray-800 border border-gray-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      {kits.map((kit) => (
        <option key={kit.modelName} value={kit.modelName}>
          {kit.displayName}
        </option>
      ))}
    </select>
  );
}
