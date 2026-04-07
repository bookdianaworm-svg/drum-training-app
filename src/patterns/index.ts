/**
 * Built-in drum patterns
 */

export interface PatternFile {
  name: string;
  midiBase64: string;
}

export { basic444BeatMidiBase64 } from './basic-4-4-beat';
export { snareKickIntroMidiBase64 } from './snare-kick-intro';
export { hihatGrooveMidiBase64 } from './hihat-groove';

export const patterns: PatternFile[] = [
  {
    name: 'Basic 4/4 Beat',
    midiBase64: 'TVRoZAAAAAYAAQABAeBNVHJrAAAA9wD/UQMKLCsAmSRkPIkkAIdAmSRkh3yJJACDYJkmZIQciSYAiyCZJmSLXIkmAACZKlAeiSoAgXCZKlCCDokqAINgmSpQg36JKgCFUJkqUIVuiSoAh0CZKlCHXokqAIkwmSpQiU6JKgCLIJkqUIs+iSoAjRCZKlCNLokqAI8AmSRkjzyJJACWQJkkZJZ8iSQAkmCZJmSTHIkmAJogmSZkmlyJJgCPAJkqUI8eiSoAkHCZKlCRDokqAJJgmSpQkn6JKgCUUJkqUJRuiSoAlkCZKlCWXokqAJgwmSpQmE6JKgCaIJkqUJo+iSoAnBCZKlCcLokqAAD/LwA=',
  },
  {
    name: 'Snare-Kick Intro',
    midiBase64: 'TVRoZAAAAAYAAQABAeBNVHJrAAAAqQD/UQMLcbAAmSRkPIkkAINgmSZkhByJJgCHQJkkZId8iSQAiyCZJmSLXIkmAI8AmSRkjzyJJACSYJkmZJMciSYAlkCZJGSWfIkkAJogmSZkmlyJJgCeAJkkZJ48iSQAoWCZJmSiHIkmAKVAmSRkpXyJJACpIJkmZKlciSYArQCZJGStPIkkALBgmSZksRyJJgC0QJkkZLR8iSQAuCCZJmS4XIkmAAD/LwA=',
  },
  {
    name: 'Hi-Hat Groove',
    midiBase64: 'TVRoZAAAAAYAAQABAeBNVHJrAAABlgD/UQMJJ8AAmSRkPIkkAIdAmSRkh3yJJACDYJkmZIQciSYAiyCZJmSLXIkmAACZKkYUiSoAeJkqRoEMiSoAgXCZKkaCBIkqAIJomSpGgnyJKgCDYJkqRoN0iSoAhFiZKkaEbIkqAIVQmSpGhWSJKgCGSJkqRoZciSoAh0CZKkaHVIkqAIg4mSpGiEyJKgCJMJkqRolEiSoAiiiZKkaKPIkqAIsgmSpGizSJKgCMGJkqRowsiSoAjRCZKkaNJIkqAI4ImSpGjhyJKgCPAJkkZI88iSQAlkCZJGSWfIkkAJJgmSZkkxyJJgCaIJkmZJpciSYAjwCZKkaPFIkqAI94mSpGkAyJKgCQcJkqRpEEiSoAkWiZKkaRfIkqAJJgmSpGknSJKgCTWJkqRpNsiSoAlFCZKkaUZIkqAJVImSpGlVyJKgCWQJkqRpZUiSoAlziZKkaXTIkqAJgwmSpGmESJKgCZKJkqRpk8iSoAmiCZKkaaNIkqAJsYmSpGmyyJKgCcEJkqRpwkiSoAnQiZKkadHIkqAAD/LwA=',
  },
];
