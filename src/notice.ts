/** 자료가 늦거나, 비었거나, 받지 못했을 때 화면에 띄우는 말. 여기 말고 다른 곳에는 적지 않는다. */
export const SLOW = 'GenRank.com 새 측정을 확인하고 있어요. 연결이 느려요.';
export const EMPTY = '이번 주에는 이 질문에 나라를 답한 AI가 없어요. 위에서 다른 질문을 골라 주세요.';
export const EMPTY_WEEK = '이번 주에 받은 AI 답이 비어 있어요. 지난 자료로 보여 드려요.';
export const failed = (week: string) => `새 측정을 확인하지 못했어요. 지금 보이는 것은 ${week} 주 자료예요.`;
export const changed = (week: string) => `${week} 주 새 답이 나와서 화면을 바꿨어요.`;
export const INK_SLOW = '연결이 느려서 손글씨를 아직 받고 있어요.';
export const INK_FAILED = '손글씨를 받지 못했어요.';
export const INK_NONE = '손글씨에 없는 글자는 빈칸으로 나와요.';
