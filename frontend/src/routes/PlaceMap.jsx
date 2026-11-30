import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { categories, categoryOf } from '../categories.js'
import { INK, cartoonTileLayer } from '../mapStyle.js'

// 지도가 움직일 수 있는 범위: 장소 범위의 가로세로 50%만큼 더. 더 넓히려면 이 값을 키운다.
const MOVE_PAD = 0.5
// 처음 맞춘 크기에서 더 축소할 수 있는 단계 수
const ZOOM_OUT_STEPS = 1

// 마커를 눌렀을 때 보이는 팝업. 서버에서 온 글을 HTML로 넣지 않고 textContent로만 넣는다.
function popupContent(place) {
  const c = categoryOf(place.contenttypeid)
  const box = document.createElement('div')
  const title = document.createElement('div')
  title.className = 'place-popup-title'
  title.textContent = `${c.emoji} ${place.title}`
  const category = document.createElement('div')
  category.className = 'place-popup-sub'
  category.textContent = c.name
  const addr = document.createElement('div')
  addr.className = 'place-popup-sub'
  addr.textContent = place.addr1
  box.append(title, category, addr)
  return box
}

// 지역 화면의 지도. 지역 범위 안에서만 움직이고, 장소를 카테고리 색 점으로 보인다.
export default function PlaceMap({ region, places, onSelect }) {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(null)
  // onSelect가 바뀌어도 지도를 다시 만들지 않으려고 ref로 들고 있는다
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  })

  // 지도 만들기 (지역이 바뀔 때만)
  useEffect(() => {
    const bounds = L.latLngBounds(region.bounds)
    const map = L.map(mapEl.current, {
      zoomSnap: 0.25,
      maxZoom: 17,
      maxBoundsViscosity: 1,
      renderer: L.canvas({ padding: 0.5 }), // 637개 점도 가볍게 그린다
    })
    map.fitBounds(bounds)
    // 장소가 있는 범위보다 넉넉하게(MOVE_PAD) 움직일 수 있게 하고, 그 밖으로는 끌고 갈 수 없게 한다
    const movable = bounds.pad(MOVE_PAD)
    map.setMaxBounds(movable)
    map.setMinZoom(map.getZoom() - ZOOM_OUT_STEPS)
    cartoonTileLayer(movable).addTo(map)

    // 범례: 색과 카테고리 이름
    const legend = L.control({ position: 'bottomleft' })
    legend.onAdd = () => {
      const div = L.DomUtil.create('div', 'map-legend')
      Object.values(categories).forEach((c) => {
        const row = L.DomUtil.create('div', 'map-legend-item', div)
        const dot = L.DomUtil.create('span', 'map-legend-dot', row)
        dot.style.background = c.color
        const label = L.DomUtil.create('span', '', row)
        label.textContent = c.name
      })
      return div
    }
    legend.addTo(map)

    mapRef.current = map
    markersRef.current = L.layerGroup().addTo(map)
    return () => {
      map.remove()
      mapRef.current = null
      markersRef.current = null
    }
  }, [region])

  // 장소가 바뀌면(필터 · 검색) 점을 다시 그린다
  useEffect(() => {
    const group = markersRef.current
    if (!group) return
    group.clearLayers()
    places.forEach((p) => {
      const c = categoryOf(p.contenttypeid)
      L.circleMarker([Number(p.mapy), Number(p.mapx)], {
        radius: 6,
        color: INK,
        weight: 1.5,
        fillColor: c.color,
        fillOpacity: 0.9,
      })
        .bindPopup(() => popupContent(p))
        .on('click', () => onSelectRef.current?.(p.contentid))
        .addTo(group)
    })
  }, [places, region])

  return <div ref={mapEl} className="cartoon-map region-map"></div>
}
