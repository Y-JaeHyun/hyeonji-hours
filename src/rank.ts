/** scripts/fetch.ts가 GenRank.com API에서 받아 줄인 자료. */
export interface Question { slug: string; text: string; models: number; picks: { name: string; models: string[]; best: number }[] }
export interface Rank { week: string; category: string; rankings: { name: string; rank: number; id: string }[]; questions: Question[] }
export const CATEGORY = 'places-travel-countries';
export const SOURCE = `https://www.genrank.com/ko-kr/c/${CATEGORY}`;
