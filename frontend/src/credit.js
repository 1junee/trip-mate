// cpyrhtDivCd는 'Type1' · 'Type3'처럼 온다. 사진 출처를 공공누리 유형과 함께 보인다.
export function photoCredit(cpyrhtDivCd) {
  const n = /^Type(\d)$/.exec(cpyrhtDivCd)?.[1]
  return n ? `출처: 한국관광공사 (공공누리 제${n}유형)` : '출처: 한국관광공사'
}
