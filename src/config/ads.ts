/**
 * Настройки на рекламите (Google AdSense).
 *
 * Докато `publisherId` е празно, рекламите са ИЗКЛЮЧЕНИ: не се зарежда външен скрипт и не се показва нищо.
 * За да се включат:  1) попълни `publisherId` (вид „ca-pub-0000000000000000“);
 *                    2) попълни идентификаторите на рекламните блокове по-долу (AdSense → Реклами → По рекламни блокове);
 *                    3) добави файл public/ads.txt с реда от AdSense.
 * За да се махнат изцяло: върни `publisherId` на '' (или премахни компонентите <AdSlot /> от страниците).
 */
export const ADS = {
  publisherId: '',
  /** Идентификатори на рекламните блокове (data-ad-slot). */
  slots: {
    home: '',
    lessonMiddle: '',
    lessonEnd: '',
    exam: '',
  },
} as const;

export type AdSlotName = keyof typeof ADS.slots;
