/**
 * Crisp inline SVG icons (1.8px stroke, Lucide-style) — 100% offline, zero bundle overhead.
 */
const base = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  snow: base('<path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/><path d="M12 6 9.5 3.5M12 6l2.5-2.5M12 18l-2.5 2.5M12 18l2.5 2.5"/>'),
  duct: base('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v10M17 7v10M10 12h4"/>'),
  gauge: base('<path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'),
  wind: base('<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>'),
  folder: base('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  sun: base('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  moon: base('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  plus: base('<path d="M12 5v14M5 12h14"/>'),
  trash: base('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  save: base('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>'),
  download: base('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>'),
  print: base('<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
  copy: base('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  arrowRight: base('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  check: base('<path d="M20 6 9 17l-5-5"/>'),
  thermo: base('<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>'),
  unit: base('<rect x="3" y="5" width="18" height="10" rx="2"/><path d="M7 19h10M9 15v4M15 15v4M7 10h6M16 10h1"/>'),
  bolt: base('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
  droplet: base('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>'),
  swap: base('<path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/>'),
  grid: base('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  arrowLeft: base('<path d="M19 12H5M11 18l-6-6 6-6"/>'),
  search: base('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  pump: base('<circle cx="12" cy="12" r="6"/><path d="M12 6V3h6M6 12H2M18 12h4M9 12h6M12 9v6"/>'),
  outlet: base('<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
};
