import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { categories, categoryOf } from '../categories.js'
import { INK, cartoonTileLayer } from '../mapStyle.js'

// 지도가 움직일 수 있는 범위: 장소 범위의 가로세로 50%만큼 더. 더 넓히려면 이 값을 키운다.
const MOVE_PAD = 0.5
// 처음 맞춘 크기에서 더 축소할 수 있는 단계 수
const ZOOM_OUT_STEPS = 1
// 이 확대 단계 이상이면 점 대신 이모지로 그린다. 지도를 보며 정한 값으로 고친다.
const EMOJI_ZOOM = 14
// 리스트에서 장소를 고르면 최소 이 확대 단계까지 확대해 보여 준다(이모지 단계)
const FOCUS_ZOOM = 15

const latlngOf = (p) => [Number(p.mapy), Number(p.mapx)]

// 마커를 눌렀을 때 보이는 팝업. 서버에서 온 글을 HTML로 넣지 않고 textContent로만 넣는다.
function popupContent(place, onDetail) {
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
  if (onDetail) {
    const more = document.createElement('button')
    more.type = 'button'
    more.className = 'btn btn-link btn-sm p-0 mt-1'
    more.textContent = '자세히 보기'
    more.addEventListener('click', () => onDetail(place.contentid))
    box.append(more)
  }
  return box
}

// 확대했을 때 보이는 이모지 마커. 색은 같은 카테고리 색 원으로 깐다.
// html에는 우리 코드의 상수(이모지 · 색)만 넣고 서버에서 온 글은 넣지 않는다.
function emojiIcon(contenttypeid) {
  const c = categoryOf(contenttypeid)
  return L.divIcon({
    className: 'emoji-pin-wrap',
    html: `<span class="emoji-pin" style="--c:${c.color}">${c.emoji}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })
}

// 지역 화면의 지도. 지역 범위 안에서만 움직인다.
// 멀리서는 카테고리 색 점, 가까이서는 이모지로 보이고, 리스트와 선택을 주고받는다.
export default function PlaceMap({ region, places, selectedId, onSelect, onDetail }) {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const layersRef = useRef(null) // { dots, emoji, highlight, popup }
  const itemsRef = useRef([]) // 지금 보이는 장소들의 { place, latlng, emojiMarker }
  // 마커를 눌러 고른 경우엔 지도를 움직이지 않으려고, 마지막으로 처리한 선택 번호를 기억한다
  const handledIdRef = useRef(null)
  // onSelect가 바뀌어도 지도를 다시 만들지 않으려고 ref로 들고 있는다
  const onSelectRef = useRef(onSelect)
  const onDetailRef = useRef(onDetail)
  // 선택된 장소는 팝업이 열려 있으니, 마우스를 올려도 툴팁을 또 띄우지 않으려고 ref로 들고 있는다
  const selectedIdRef = useRef(selectedId)
  useEffect(() => {
    onSelectRef.current = onSelect
    onDetailRef.current = onDetail
    selectedIdRef.current = selectedId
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

    // 점 · 이모지 · 선택 강조 · 팝업은 마커와 따로 들고 있어서, 마커를 다시 그려도 사라지지 않는다
    const layers = {
      dots: L.layerGroup(),
      emoji: L.layerGroup(),
      highlight: L.layerGroup().addTo(map),
      popup: L.popup({ offset: [0, -6] }),
    }
    layersRef.current = layers
    mapRef.current = map

    // 확대 단계에 따라 점 ↔ 이모지를 바꾼다. 이모지는 화면에 보이는 범위의 마커만 그린다(성능).
    const sync = () => {
      if (map.getZoom() >= EMOJI_ZOOM) {
        if (map.hasLayer(layers.dots)) map.removeLayer(layers.dots)
        const view = map.getBounds().pad(0.2)
        layers.emoji.clearLayers()
        itemsRef.current.forEach((item) => {
          if (view.contains(item.latlng)) layers.emoji.addLayer(item.emojiMarker)
        })
        if (!map.hasLayer(layers.emoji)) layers.emoji.addTo(map)
      } else {
        if (map.hasLayer(layers.emoji)) map.removeLayer(layers.emoji)
        if (!map.hasLayer(layers.dots)) layers.dots.addTo(map)
      }
    }
    map.on('zoomend moveend', sync)
    layers.sync = sync

    return () => {
      map.off('zoomend moveend', sync)
      map.remove()
      mapRef.current = null
      layersRef.current = null
      itemsRef.current = []
    }
  }, [region])

  // 장소가 바뀌면(필터 · 검색) 점과 이모지 마커를 새로 만든다
  useEffect(() => {
    const layers = layersRef.current
    if (!layers) return
    layers.dots.clearLayers()
    layers.emoji.clearLayers()

    // 마커를 누르면 지도는 움직이지 않고 선택만 알린다(팝업 · 강조는 선택 효과가 연다)
    const choose = (id) => {
      handledIdRef.current = id
      onSelectRef.current?.(id)
    }

    itemsRef.current = places.map((p) => {
      const c = categoryOf(p.contenttypeid)
      const latlng = latlngOf(p)
      // 마우스를 올리면 뜨는 정보(내용은 올릴 때 만든다). 점 · 이모지 모두 같은 내용이다.
      // 누르면 팝업이 열리므로, 누르는 순간 툴팁을 닫고 선택된 동안에는 다시 띄우지 않는다.
      const wire = (marker, offsetY) =>
        marker
          .bindTooltip(() => popupContent(p), {
            direction: 'top',
            offset: [0, offsetY],
            className: 'place-tooltip',
          })
          .on('click', (e) => {
            e.target.closeTooltip()
            choose(p.contentid)
          })
          .on('tooltipopen', (e) => {
            if (selectedIdRef.current === p.contentid) e.target.closeTooltip()
          })
      wire(
        L.circleMarker(latlng, {
          radius: 6,
          color: INK,
          weight: 1.5,
          fillColor: c.color,
          fillOpacity: 0.9,
        }),
        -8,
      ).addTo(layers.dots)
      const emojiMarker = wire(
        L.marker(latlng, {
          icon: emojiIcon(p.contenttypeid),
          keyboard: false, // 수백 개가 탭 키 순서에 끼어들지 않게
        }),
        -16,
      )
      return { place: p, latlng, emojiMarker }
    })
    layers.sync()
  }, [places, region])

  // 선택이 바뀌면 강조 · 팝업을 새로 그리고, 리스트에서 고른 경우에만 그 위치로 이동한다
  useEffect(() => {
    const map = mapRef.current
    const layers = layersRef.current
    if (!map || !layers) return
    layers.highlight.clearLayers()

    const item = itemsRef.current.find((i) => i.place.contentid === selectedId)
    if (!item) {
      map.closePopup(layers.popup)
      if (selectedId == null) handledIdRef.current = null
      return
    }

    L.circleMarker(item.latlng, {
      radius: 15,
      color: INK,
      weight: 3,
      dashArray: '4 3',
      fill: false,
      interactive: false,
    }).addTo(layers.highlight)
    layers.popup
      .setLatLng(item.latlng)
      .setContent(
        popupContent(
          item.place,
          onDetailRef.current && ((id) => onDetailRef.current(id)),
        ),
      )
      .openOn(map)

    // 이미 처리한 선택(마커를 눌러 고른 것, 또는 필터로 목록만 바뀐 것)은 다시 이동하지 않는다
    if (handledIdRef.current === selectedId) return
    handledIdRef.current = selectedId
    map.flyTo(item.latlng, Math.max(map.getZoom(), FOCUS_ZOOM), { duration: 0.8 })
  }, [selectedId, places, region])

  return <div ref={mapEl} className="cartoon-map region-map"></div>
}
