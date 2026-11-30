// 지역 설정은 여기 한 곳에만 둔다. 지역을 추가하려면 배열에 한 줄을 더하고 enabled를 켠다.
// 홈 지도의 마커 · 흐림 처리, 지역 화면의 지도 범위가 모두 이 값에서 나온다.
export const regions = [
  {
    slug: 'gyeongju',
    name: '경주',
    emoji: '🏯',
    center: [35.8562, 129.2247],
    bounds: [
      [35.65, 129.0],
      [36.05, 129.52],
    ],
    enabled: true,
  },
]

export function findRegion(slug) {
  return regions.find((r) => r.slug === slug && r.enabled)
}
