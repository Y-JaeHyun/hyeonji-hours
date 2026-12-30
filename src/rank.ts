/** scripts/fetch.ts가 GenRank.com API에서 받아 줄인 자료. */
export interface Question { slug: string; text: string; models: number; picks: { name: string; models: string[]; best: number }[] }
export interface Rank { week: string; category: string; rankings: { name: string; slug?: string; rank: number; id: string }[]; questions: Question[]; answers?: Answer[] }
/** 지수의 이름을 places.ts의 이름에 맞춘다. 예: 조지아 (국가) */
export const plain = (name: string) => (name === 'United Arab Emirates' ? '아랍에미리트' : name.replace(/\s*\([^)]*\)$/, ''));
export const CATEGORY = 'places-travel-countries';
export const SOURCE = `https://www.genrank.com/ko-kr/c/${CATEGORY}`;
/** AI 답 한 편. 문장은 짧게 잘라 둔 인용이고 원문은 GenRank.com 질문 쪽에 있다. */
export interface Answer { q: string; week: string; model: string; names: string[]; jetlag: string | null; flight: string | null; says: Record<string, string> }
