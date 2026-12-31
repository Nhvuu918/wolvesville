/* ==========================================================================
   Wolvesville UI V2 Preview — Original Inline SVG Icon Set
   Clean 24x24 geometric strokes matching antique-brass / moon aesthetic.
   Zero external icon font or CDN dependencies.
   ========================================================================== */

const base = (body, cls = '') =>
  `<svg class="wv-icon ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  moon: (cls = '') => base('<path d="M20.4 14.5A8.5 8.5 0 0 1 9.5 3.6a8.5 8.5 0 1 0 10.9 10.9Z"/>', cls),
  dawn: (cls = '') => base('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>', cls),
  crown: (cls = '') => base('<path d="m3 18 2-10 4.5 4L12 6l2.5 6L19 8l2 10H3Z"/><path d="M4 21h16"/>', cls),
  bell: (cls = '') => base('<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.73 20a2 2 0 0 1-3.46 0"/>', cls),
  shield: (cls = '') => base('<path d="M12 2.8 4.5 6v5.5c0 4.7 3.2 8.7 7.5 9.7 4.3-1 7.5-5 7.5-9.7V6L12 2.8Z"/>', cls),
  scales: (cls = '') => base('<path d="M12 3v18M6 21h12M4 7h16"/><path d="m6 7-3 6h6L6 7ZM18 7l-3 6h6l-3-6Z"/>', cls),
  chat: (cls = '') => base('<path d="M21 12a8 8 0 0 1-8 8c-1.4 0-2.7-.3-3.9-1L4 20l1.1-4.3A8 8 0 1 1 21 12Z"/>', cls),
  scroll: (cls = '') => base('<path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8M8 13h8M8 17h5"/>', cls),
  users: (cls = '') => base('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.2"/><path d="M16.5 14.5a4.5 4.5 0 0 1 4 4.5"/>', cls),
  arrowLeft: (cls = '') => base('<path d="M19 12H5M11 6l-6 6 6 6"/>', cls),
  arrowRight: (cls = '') => base('<path d="M5 12h14M13 6l6 6-6 6"/>', cls),
  check: (cls = '') => base('<path d="m5 12.5 4.5 4.5L19 7.5"/>', cls),
  close: (cls = '') => base('<path d="M6 6l12 12M18 6 6 18"/>', cls),
  plus: (cls = '') => base('<path d="M12 5v14M5 12h14"/>', cls),
  key: (cls = '') => base('<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21M18 12v3M15 12v2"/>', cls),
  eye: (cls = '') => base('<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>', cls),
  sparkle: (cls = '') => base('<path d="m12 3 1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9L12 3Z"/>', cls),
  sliders: (cls = '') => base('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', cls),
  clock: (cls = '') => base('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.7l3 2"/>', cls),
  volumeOn: (cls = '') => base('<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>', cls),
  volumeOff: (cls = '') => base('<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6M21 9l-5 6"/>', cls),
  send: (cls = '') => base('<path d="m4 12 16-8-5.5 16-3-6.5L4 12Z"/>', cls),
  skull: (cls = '') => base('<circle cx="12" cy="10" r="6"/><path d="M9 16v3h6v-3M10 10h.01M14 10h.01M12 12.5v1"/>', cls),
  lock: (cls = '') => base('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', cls),
  card: (cls = '') => base('<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>', cls),
  flame: (cls = '') => base('<path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-3.5-2.6-6-4-8.5-.4 2.2-1.8 3.2-2.5 3.5C12.2 6.8 11.4 4.4 10 3c-.6 3.6-4.5 6.6-4.5 11.5A6.5 6.5 0 0 0 12 21Z"/>', cls),
  warning: (cls = '') => base('<path d="m12 3.5 9 16.5H3L12 3.5Z"/><path d="M12 10v4.5M12 17.3h.01"/>', cls),
  compass: (cls = '') => base('<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2.2 5.2-4.8 1.8 2.2-5.2 4.8-1.8Z"/>', cls),
};
