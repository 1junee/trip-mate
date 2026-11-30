import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import L from 'leaflet'
import { regions } from '../regions.js'
import { INK, PARCHMENT, cartoonTileLayer } from '../mapStyle.js'
import './Home.css'

// 대한민국 전체
const KOREA_BOUNDS = L.latLngBounds([33.0, 124.5], [38.7, 131.9])

// 홈: 만화 · 고전풍 대한민국 지도. enabled인 지역만 선명하고 눌러서 들어갈 수 있다.
export default function Home() {
  const mapEl = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const map = L.map(mapEl.current, {
      zoomSnap: 0.25,
      maxZoom: 9,
      maxBoundsViscosity: 1,
      attributionControl: true,
    })
    map.fitBounds(KOREA_BOUNDS)
    // 처음 맞춘 크기보다 더 축소하지 못하게 하고, 한국 밖으로 끌고 갈 수 없게 한다
    map.setMinZoom(map.getZoom())
    map.setMaxBounds(KOREA_BOUNDS.pad(0.1))

    // 타일은 한국 범위 안에서만 불러온다(OpenStreetMap, 출처 표시 필수)
    cartoonTileLayer(KOREA_BOUNDS.pad(0.1)).addTo(map)

    const enabled = regions.filter((r) => r.enabled)
    const goTo = (region) => navigate(`/${region.slug}`)

    // 한국 전체를 덮는 반투명 양피지색 층에 활성 지역 영역을 구멍으로 뚫어, 그 부분만 선명하게 한다
    const outer = KOREA_BOUNDS.pad(0.5)
    const outerRing = [
      outer.getSouthWest(),
      outer.getNorthWest(),
      outer.getNorthEast(),
      outer.getSouthEast(),
    ]
    const holes = enabled.map((r) => {
      const [[s, w], [n, e]] = r.bounds
      return [[s, w], [n, w], [n, e], [s, e]]
    })
    L.polygon([outerRing, ...holes], {
      stroke: false,
      fillColor: PARCHMENT,
      fillOpacity: 0.7,
      interactive: false, // 흐린 곳은 눌러도 반응이 없다
    }).addTo(map)

    enabled.forEach((region) => {
      // 경주 영역 테두리. 안쪽을 눌러도 들어간다.
      L.rectangle(region.bounds, {
        color: INK,
        weight: 2,
        dashArray: '6 4',
        fillOpacity: 0,
      })
        .on('click', () => goTo(region))
        .addTo(map)

      // 🏯 + 이름 표시. 맥동해서 눌러 볼 수 있음을 알린다.
      L.marker(region.center, {
        icon: L.divIcon({
          className: 'region-pin',
          html: `<span class="region-pin-emoji">${region.emoji}</span><span class="region-pin-name">${region.name}</span>`,
          iconSize: [80, 70],
          iconAnchor: [40, 35],
        }),
        title: `${region.name} 들어가기`,
        keyboard: true,
      })
        .on('click', () => goTo(region))
        .addTo(map)
    })

    return () => map.remove()
  }, [navigate])

  return (
    <div className="home">
      <header className="home-banner">
        <h1 className="home-title">경주 여행 도우미</h1>
        <p className="home-sub">길을 떠나 볼 곳을 골라 보세요</p>
      </header>
      <div className="home-frame">
        <div ref={mapEl} className="cartoon-map home-map"></div>
      </div>
    </div>
  )
}
