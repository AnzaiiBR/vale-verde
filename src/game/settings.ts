export interface Settings { sound: boolean; volume: number; timeSpeed: number; zoom: 'auto' | number; showHelp: boolean; }
const KEY = 'vale-verde:settings';
export const settings: Settings = { sound: true, volume: 0.5, timeSpeed: 1, zoom: 'auto', showHelp: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* ignora */ }
export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignora */ } }
