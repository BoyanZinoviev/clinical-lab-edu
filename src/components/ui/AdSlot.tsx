import { useEffect, useRef } from 'react';
import { ADS, type AdSlotName } from '../../config/ads';
import { adPreview, adsEnabled } from '../../lib/ads';

/**
 * Място за реклама. Показва се само ако:
 *  – рекламите са включени (config/ads.ts) и блокът има идентификатор → истинска реклама на AdSense; или
 *  – е отворен режимът за преглед (?adpreview=1) → рамка, която показва къде би стояла рекламата.
 * Иначе не изобразява нищо. Рекламата винаги е ясно означена с „Реклама“ и никога не се слага по време на самия изпит.
 */
export function AdSlot({ name, className = '' }: { name: AdSlotName; className?: string }) {
  const slotId = ADS.slots[name];
  const live = adsEnabled() && slotId !== '';
  const pushed = useRef(false);

  useEffect(() => {
    if (!live || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* блокирана или недостъпна реклама – не е критично */
    }
  }, [live]);

  if (live) {
    return (
      <aside className={`ad-slot no-print ${className}`} aria-label="Реклама">
        <p className="ad-label">Реклама</p>
        <ins
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={ADS.publisherId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  if (adPreview()) {
    return (
      <aside className={`ad-slot ad-preview no-print ${className}`} aria-label="Преглед на място за реклама" data-ad-preview={name}>
        <p className="ad-label">Реклама</p>
        <div className="ad-preview-box">
          <span>Тук би стояла рекламата</span>
          <span className="text-[0.7rem] opacity-70">преглед · реалният размер зависи от AdSense (напр. 728×90 или 300×250)</span>
        </div>
      </aside>
    );
  }

  return null;
}
