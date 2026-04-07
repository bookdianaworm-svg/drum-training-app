import { useState } from 'react';
import { Midi } from '@tonejs/midi';
import { patterns, PatternFile } from '../../patterns/index';

interface PatternSelectorProps {
  onSelect: (midi: Midi, pattern: PatternFile) => void;
  onPlay: (midi: Midi) => void;
}

export function PatternSelector({ onSelect, onPlay }: PatternSelectorProps) {
  const [selectedPattern, setSelectedPattern] = useState<PatternFile | null>(null);
  const [parsedMidi, setParsedMidi] = useState<Midi | null>(null);

  const handleSelect = (pattern: PatternFile) => {
    setSelectedPattern(pattern);
    const binaryString = atob(pattern.midiBase64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const midi = new Midi(bytes);
    setParsedMidi(midi);
    onSelect(midi, pattern);
  };

  const handlePlay = () => {
    if (parsedMidi) {
      onPlay(parsedMidi);
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-lg font-semibold mb-4">Select Pattern</h2>

      <div className="space-y-2 mb-4">
        {patterns.map((pattern) => (
          <label
            key={pattern.name}
            className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <input
              type="radio"
              name="pattern"
              value={pattern.name}
              checked={selectedPattern?.name === pattern.name}
              onChange={() => handleSelect(pattern)}
              className="mr-3"
            />
            <span>{pattern.name}</span>
          </label>
        ))}
      </div>

      {selectedPattern && (
        <div className="space-y-3">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">{selectedPattern.name}</span>
            {parsedMidi && (
              <>
                {' • '}
                <span>BPM: {parsedMidi.header.tempos[0]?.bpm ?? '—'}</span>
              </>
            )}
          </div>

          <button
            onClick={handlePlay}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Play
          </button>
        </div>
      )}
    </div>
  );
}
