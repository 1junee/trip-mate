import { useEffect } from 'react'
import { categories } from '../categories.js'
import PlaceCard from './PlaceCard.jsx'

export default function PlaceList({
  slug,
  places,
  total,
  type,
  onType,
  query,
  onQuery,
  selectedId,
  onSelect,
}) {
  // 선택이 바뀌면(지도 마커를 눌렀을 때 등) 그 항목이 리스트 안에서 보이는 위치로 스크롤한다
  useEffect(() => {
    if (selectedId == null) return
    document
      .getElementById(`place-${selectedId}`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selectedId])

  return (
    <div className="d-flex flex-column h-100">
      <div className="d-flex gap-2 mb-2">
        <select
          className="form-select form-select-sm w-auto"
          value={type}
          onChange={(e) => onType(e.target.value)}
          aria-label="카테고리"
        >
          <option value="">전체</option>
          {Object.entries(categories).map(([id, c]) => (
            <option key={id} value={id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <input
          type="search"
          className="form-control form-control-sm"
          placeholder="이름으로 찾기"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          aria-label="이름 검색"
        />
      </div>
      <div className="small text-muted mb-2">
        {total}곳 중 {places.length}곳
      </div>

      {places.length === 0 ? (
        <p className="text-muted text-center py-4">조건에 맞는 장소가 없습니다.</p>
      ) : (
        <ul
          className="list-group overflow-auto"
          style={{ maxHeight: '70vh' }}
        >
          {places.map((place) => (
            <PlaceCard
              key={place.contentid}
              place={place}
              slug={slug}
              selected={place.contentid === selectedId}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
