import { useEffect } from 'react'
import { Link } from 'react-router'
import { categories, categoryOf } from '../categories.js'
import { photoCredit } from '../credit.js'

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
          {places.map((p) => {
            const c = categoryOf(p.contenttypeid)
            return (
              <li
                key={p.contentid}
                id={`place-${p.contentid}`}
                className={
                  'list-group-item list-group-item-action d-flex gap-2 align-items-start' +
                  (p.contentid === selectedId ? ' active' : '')
                }
                role="button"
                tabIndex={0}
                onClick={() => onSelect(p.contentid)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(p.contentid)
                  }
                }}
              >
                <span
                  className="rounded-circle flex-shrink-0 mt-1"
                  style={{
                    width: 12,
                    height: 12,
                    background: c.color,
                    border: '2px solid #3b2a1a',
                  }}
                  aria-hidden="true"
                ></span>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-semibold">
                    <span className="me-1">{c.emoji}</span>
                    {p.title}
                  </div>
                  <div className="small opacity-75">{p.addr1}</div>
                  <Link
                    to={`/${slug}/places/${p.contentid}`}
                    className="small"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    자세히 보기
                  </Link>
                </div>
                {p.firstimage && (
                  <figure className="m-0 flex-shrink-0 text-end" style={{ width: 72 }}>
                    <img
                      src={p.firstimage}
                      alt={p.title}
                      loading="lazy"
                      width="72"
                      height="54"
                      className="rounded"
                      style={{ objectFit: 'cover' }}
                      onError={(e) => {
                        // 깨진 이미지 아이콘이 보이지 않게 사진과 출처를 함께 숨긴다
                        e.currentTarget.parentElement.style.display = 'none'
                      }}
                    />
                    <figcaption className="opacity-75" style={{ fontSize: 9 }}>
                      {photoCredit(p.cpyrhtDivCd)}
                    </figcaption>
                  </figure>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
