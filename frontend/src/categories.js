// contenttypeid(TourAPI 그대로) → 카테고리 이름 · 이모지 · 색
export const categories = {
  12: { name: '관광지', emoji: '🏯', color: '#d9482b' },
  14: { name: '문화시설', emoji: '🏛️', color: '#8e3b8f' },
  15: { name: '축제', emoji: '🎏', color: '#e87fa8' },
  25: { name: '여행코스', emoji: '🧭', color: '#2b2b2b' },
  28: { name: '레포츠', emoji: '⛺', color: '#4d8a3c' },
  32: { name: '숙박', emoji: '🏠', color: '#2a3f8f' },
  38: { name: '쇼핑', emoji: '🛍️', color: '#c9962b' },
  39: { name: '음식점', emoji: '🍚', color: '#1f8f8a' },
}

const unknown = { name: '기타', emoji: '📍', color: '#777777' }

export function categoryOf(contenttypeid) {
  return categories[contenttypeid] ?? unknown
}
