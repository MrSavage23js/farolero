// Progreso guardado en este navegador.
const KEY = 'farolero.v1';
const base = { coins: 0, altar: {}, best: 0, wins: 0, sound: true, quality: null };
let data = { ...base };
try { data = { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* sin almacenamiento: se juega igual */ }
export const save = data;
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* nada */ } }
