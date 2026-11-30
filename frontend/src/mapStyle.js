// 홈과 지역 화면이 함께 쓰는 지도 스타일. 필터(세피아)는 map.css의 .cartoon-map이 입힌다.
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './map.css'

export const INK = '#3b2a1a'
export const PARCHMENT = '#e8d9b5'

// OpenStreetMap 타일. 출처 표시 필수. bounds 밖의 타일은 불러오지 않는다.
export function cartoonTileLayer(bounds) {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    bounds,
  })
}
