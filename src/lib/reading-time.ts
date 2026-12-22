/** Bir notun HTML'indeki kelime sayısı. */
export function countWords(htmlContent: string): number {
  if (!htmlContent) return 0;
  return htmlContent
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * HTML içeriğinden tahmini okuma süresini hesaplar.
 * Ortalama okuma hızı: 200 kelime/dakika (Türkçe)
 */
export function estimateReadingTime(htmlContent: string): number {
  if (!htmlContent) return 0;
  // 200 kelime/dakika — minimum 1 dakika
  return Math.max(1, Math.ceil(countWords(htmlContent) / 200));
}

/**
 * Okuma süresini Türkçe formatla gösterir.
 */
export function formatReadingTime(minutes: number): string {
  if (minutes <= 0) return "";
  if (minutes === 1) return "1 dk okuma";
  return `${minutes} dk okuma`;
}
