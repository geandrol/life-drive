// @ts-check
// Modo tela cheia: API padrão com fallback para o prefixo webkit (Safari/iPad antigos).
// No iPhone a API não existe para páginas comuns; lá o caminho é "Adicionar à Tela de
// Início", que abre o jogo sem barras graças ao manifest (display: fullscreen).

const PREF = 'life-drive:fullscreen:v1';

/** @param {any} doc */
export function fullscreenSupported(doc = document) {
  const el = doc.documentElement;
  return !!(
    doc.fullscreenEnabled ||
    doc.webkitFullscreenEnabled ||
    el?.requestFullscreen ||
    el?.webkitRequestFullscreen
  );
}

/** @param {any} doc */
export function isFullscreen(doc = document) {
  return !!(doc.fullscreenElement || doc.webkitFullscreenElement);
}

/** @param {any} doc */
export async function enterFullscreen(doc = document) {
  if (isFullscreen(doc)) return true;
  const el = doc.documentElement;
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else return false;
    return true;
  } catch {
    return false; // sem gesto do usuário ou bloqueado pelo navegador
  }
}

/** @param {any} doc */
export async function exitFullscreen(doc = document) {
  if (!isFullscreen(doc)) return;
  try {
    if (doc.exitFullscreen) await doc.exitFullscreen();
    else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
  } catch {
    // já saiu (por exemplo, pelo gesto de voltar)
  }
}

/** @param {any} doc */
export function toggleFullscreen(doc = document) {
  return isFullscreen(doc) ? exitFullscreen(doc) : enterFullscreen(doc);
}

/**
 * Entrar em tela cheia ao tocar em Jogar? Padrão: sim em telas de toque, não no computador.
 * @param {{getItem(k: string): string | null} | null} storage
 * @param {boolean} touch
 */
export function autoFullscreenPreference(storage, touch) {
  let saved = null;
  try {
    saved = storage?.getItem(PREF) ?? null;
  } catch {
    // armazenamento indisponível
  }
  return saved === null ? touch : saved === '1';
}

/**
 * @param {{setItem(k: string, v: string): void} | null} storage
 * @param {boolean} on
 */
export function saveAutoFullscreen(storage, on) {
  try {
    storage?.setItem(PREF, on ? '1' : '0');
  } catch {
    // armazenamento indisponível
  }
}

/** @param {any} doc @param {() => void} listener */
export function onFullscreenChange(doc, listener) {
  doc.addEventListener('fullscreenchange', listener);
  doc.addEventListener('webkitfullscreenchange', listener);
}
