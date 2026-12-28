// Graphics choices, kept on this computer. Each effect can be switched off for slower machines.
const KEEP = 'ultima-alvorada-graficos';
const FULL = { shadows: true, glow: true, smooth: true, mist: true, motion: true, details: true, camp: true, weather: true, moments: true, sharp: 3, limit: false };
export const PRESETS = {
  light: { ...FULL, shadows: false, glow: false, smooth: false, mist: false, motion: false, details: false, camp: false, weather: false, sharp: 1, limit: true },
  medium: { ...FULL, smooth: false, mist: false, sharp: 2 },
  full: FULL,
};
export const SWITCHES = [['shadows', 'Sombras'], ['glow', 'Brilho das luzes'], ['smooth', 'Bordas suaves'], ['mist', 'Névoa em movimento'], ['motion', 'Vento, nuvens e vaga-lumes'], ['details', 'Grama, flores e detalhes'], ['camp', 'Vida no acampamento'], ['weather', 'Chuva, folhas e poeira'], ['moments', 'Câmera nos grandes momentos'], ['limit', 'Limitar a 30 quadros (poupa bateria)']];

/// `apply` receives the choices each time they change.
export function createSettings(apply) {
  let auto = true, level = 'full';
  let now = { ...FULL, moments: !matchMedia('(prefers-reduced-motion: reduce)').matches }, chosen = false;
  try { const kept = JSON.parse(localStorage.getItem(KEEP)); if (kept) { for (const k in now) if (typeof kept[k] === typeof now[k]) now[k] = kept[k]; chosen = true; auto = kept.auto !== false; if (auto && PRESETS[kept.level]) { level = kept.level; now = { ...PRESETS[level], moments: now.moments }; } } } catch { /* start with everything on */ }
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ ...now, auto, level })); } catch { /* lasts until the page closes */ } };
  const same = (p) => Object.keys(p).every((k) => p[k] === now[k]);
  const settings = {
    get now() { return now; },
    /// Whether the player ever chose; until then the game may choose for a slow machine.
    get chosen() { return chosen; },
    /// Whether the game may pick lighter graphics by itself; it remembers how far it had to go.
    get auto() { return auto; },
    follow(to = 'full') { auto = true; level = to; now = { ...PRESETS[to], moments: now.moments }; chosen = true; keep(); apply(now); },
    get preset() { return Object.keys(PRESETS).find((k) => same(PRESETS[k])) ?? 'own'; },
    set(changes) { auto = false; now = { ...now, ...changes }; chosen = true; keep(); apply(now); },
  };
  apply(now);
  return settings;
}
