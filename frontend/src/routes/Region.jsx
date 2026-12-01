import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { api } from '../api.js'
import { findRegion } from '../regions.js'
import PlaceList from './PlaceList.jsx'
import PlaceMap from './PlaceMap.jsx'

// 지역 화면: 왼쪽에 지도, 오른쪽에 장소 리스트.
export default function Region() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const region = findRegion(slug)

  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [type, setType] = useState('') // 카테고리 필터 ('' = 전체)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    if (!region) return
    let ignore = false
    api('/api/places')
      .then((data) => {
        if (!ignore) setPlaces(data)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [region])

  const filtered = useMemo(() => {
    const q = query.trim()
    return places.filter(
      (p) =>
        (type === '' || p.contenttypeid === type) &&
        (q === '' || p.title.includes(q)),
    )
  }, [places, type, query])

  // regions.js에 없거나 enabled가 아닌 주소는 홈으로 돌려보낸다
  if (!region) return <Navigate to="/" replace />

  return (
    <div className="container-fluid py-3">
      <div className="d-flex align-items-center gap-3 mb-3">
        <Link to="/" className="btn btn-sm btn-outline-secondary">
          <i className="bi bi-arrow-left me-1"></i>지도로
        </Link>
        <h1 className="h4 m-0">
          <span className="me-2">{region.emoji}</span>
          {region.name}
        </h1>
      </div>

      {loading && <p className="text-muted">불러오는 중...</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="row g-3">
          <div className="col-lg-8 order-2 order-lg-1">
            <PlaceMap
              region={region}
              places={filtered}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onDetail={(id) => navigate(`/${slug}/places/${id}`)}
            />
          </div>
          <div className="col-lg-4 order-1 order-lg-2">
            <PlaceList
              slug={slug}
              places={filtered}
              total={places.length}
              type={type}
              onType={setType}
              query={query}
              onQuery={setQuery}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
        </div>
      )}
    </div>
  )
}
