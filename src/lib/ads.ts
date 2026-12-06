import { ADS } from '../config/ads';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** Рекламите се зареждат само от http(s) и само ако е зададен издател. Офлайн файлът (file://) никога не зарежда външни ресурси. */
export function adsEnabled(): boolean {
  return ADS.publisherId !== '' && /^https?:$/.test(window.location.protocol);
}

/**
 * Режим „преглед на местата за реклами“: отваря се с ?adpreview=1 преди #, напр. https://klinichnalab.com/?adpreview=1#/izpit
 * Обикновените посетители не го виждат. Показва рамки, където биха стояли рекламите.
 */
export function adPreview(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('adpreview');
  } catch {
    return false;
  }
}

/** Зарежда скрипта на AdSense еднократно (за целия сайт). */
export function loadAdsScript(): void {
  if (!adsEnabled() || document.getElementById('adsense-js')) return;
  const s = document.createElement('script');
  s.id = 'adsense-js';
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADS.publisherId)}`;
  document.head.appendChild(s);
}
