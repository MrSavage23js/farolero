// Íconos propios de armas y mejoras (cuadro de 24 x 24).
const P = {
  chispa: '<path d="M12 1c5 6 7 9 7 13a7 7 0 0 1-14 0c0-2 1-4 3-6 0 2 1 3 2 3 1-3 0-6 2-10z"/>',
  veladoras: '<path d="M5 10h5v11H5zM14 12h5v9h-5zM7.500 2c2 3 2 6 0 6s-2-3 0-6zM16.500 4c2 3 2 6 0 6s-2-3 0-6z"/>',
  petalos: '<g><ellipse cx="12" cy="5" rx="3" ry="4.500"/><ellipse cx="12" cy="5" rx="3" ry="4.500" transform="rotate(72 12 12)"/><ellipse cx="12" cy="5" rx="3" ry="4.500" transform="rotate(144 12 12)"/><ellipse cx="12" cy="5" rx="3" ry="4.500" transform="rotate(216 12 12)"/><ellipse cx="12" cy="5" rx="3" ry="4.500" transform="rotate(288 12 12)"/></g><circle cx="12" cy="12" r="2.600" fill="#fff3dc"/>',
  cohetes: '<path d="M14 2l5 5-7 7-5-5zM6 10l5 5-3 1-3-3zM3 21l4-4M4 17l2-2M8 20l2-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M20 12v4M18 14h4M17 19h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  xolo: '<path d="M5 1l4 6h6l4-6 1 11-4 5-2 5h-4l-2-5-4-5z"/><circle cx="9" cy="12" r="1.300" fill="#1c1236"/><circle cx="15" cy="12" r="1.300" fill="#1c1236"/>',
  copal: '<path d="M5 14h14l-3 7H8z"/><path d="M9 11c-3-3 2-4 0-8M15 11c-3-3 2-4 0-8" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  huaraches: '<path d="M7 2c4-1 8 1 8 6 0 4 2 6 2 10 0 5-9 5-10 0C6 13 3 4 7 2z"/><path d="M6 8l9 3M15 7l-8 5" stroke="#1c1236" stroke-width="2"/>',
  corazon: '<path d="M12 22C4 16 2 12 2 8c0-6 7-7 10-2 3-5 10-4 10 2 0 4-2 8-10 14z"/><path d="M12 9v7M8.500 12.500h7" stroke="#fff3dc" stroke-width="2"/>',
  iman: '<path d="M12 1l2.500 6L21 5l-2 6.500 4 5-6.500 0L12 23l-4.500-6.500H1l4-5L3 5l6.500 2z"/><circle cx="12" cy="12" r="3" fill="#1c1236"/>',
  aceite: '<path d="M9 1h6v4l3 5v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10l3-5z"/><path d="M12 11c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#1c1236"/>',
  ritmo: '<path d="M9 3l12-2v15a3.500 3.500 0 1 1-3-3.400V6L12 7v11a3.500 3.500 0 1 1-3-3.400z"/>',
  sarape: '<path d="M8 2h8l6 5-2 15H4L2 7z"/><path d="M3 11h18M3.500 15h17M4 19h16" stroke="#1c1236" stroke-width="1.800"/>',
  pan: '<ellipse cx="12" cy="14" rx="11" ry="8"/><path d="M4 9l16 9M20 9L4 18" stroke="#fff3dc" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="13" r="3" fill="#fff3dc"/>',
  atole: '<path d="M4 9h13v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h2a3 3 0 0 1 0 6h-2M8 6c-2-2 2-2 0-5M13 6c-2-2 2-2 0-5" fill="none" stroke="currentColor" stroke-width="2"/>',
  monedas: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.500" fill="none" stroke="#1c1236" stroke-width="2"/>',
  bajas: '<path d="M12 2a9 9 0 0 0-9 9c0 4 2 6 4 7v4h10v-4c2-1 4-3 4-7a9 9 0 0 0-9-9z"/><circle cx="8.500" cy="12" r="2.200" fill="#1c1236"/><circle cx="15.500" cy="12" r="2.200" fill="#1c1236"/>',
};
export const icon = (id, color = '#fff3dc') => `<svg viewBox="0 0 24 24" fill="currentColor" style="color:${color}" aria-hidden="true">${P[id] || P.monedas}</svg>`;
