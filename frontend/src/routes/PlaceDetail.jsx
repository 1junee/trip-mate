import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { api } from '../api.js'
import { categoryOf } from '../categories.js'
import { photoCredit } from '../credit.js'
import { findRegion } from '../regions.js'
import PlaceMap from './PlaceMap.jsx'
import PlaceChat from './PlaceChat.jsx'

// 장소 상세: 사진 · 주소 · 소개 · 위치(지도에 이 장소만).
export default function PlaceDetail() {
  const { slug, contentid } = useParams()
  const region = findRegion(slug)

  const [place, setPlace] = useState(null)
  const [error, setError] = useState('')
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    if (!region) return
    let ignore = false
    setPlace(null)
    setError('')
    setImageFailed(false)
    api(`/api/places/${encodeURIComponent(contentid)}`)
      .then((data) => {
        if (!ignore) setPlace(data)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [region, contentid])

  if (!region) return <Navigate to="/" replace />

  const c = place ? categoryOf(place.contenttypeid) : null
  // 좌표가 0인 장소(해파랑길)는 지도에 찍을 수 없다
  const hasCoords = place && place.mapx !== '0' && place.mapy !== '0'

  return (
    <div className="container py-3">
      <Link to={`/${slug}`} className="btn btn-sm btn-outline-secondary mb-3">
        <i className="bi bi-arrow-left me-1"></i>목록으로
      </Link>

      {!place && !error && <p className="text-muted">불러오는 중...</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {place && (
        <article>
          <h1 className="h3 mb-3">
            <span className="me-2">{c.emoji}</span>
            {place.title}
            <span className="badge ms-2 fs-6" style={{ background: c.color }}>
              {c.name}
            </span>
          </h1>

          {place.firstimage && !imageFailed && (
            <figure className="mb-3">
              <img
                src={place.firstimage}
                alt={place.title}
                className="img-fluid rounded"
                style={{ maxHeight: '60vh', objectFit: 'cover' }}
                onError={() => setImageFailed(true)}
              />
              <figcaption className="small text-muted">
                {photoCredit(place.cpyrhtDivCd)}
              </figcaption>
            </figure>
          )}

          <p className="mb-3">
            <i className="bi bi-geo-alt me-1"></i>
            {place.addr1 || '주소 정보가 없습니다.'}
          </p>

          <h2 className="h5">소개</h2>
          {/* React가 글자로 넣으므로 <...>가 있어도 태그로 해석되지 않는다. 줄바꿈은 그대로 보인다 */}
          <p style={{ whiteSpace: 'pre-line' }}>
            {place.overview || '소개가 없습니다.'}
          </p>

          <PlaceChat contentid={ place.contentid }/>

          {hasCoords && (
            <>
              <h2 className="h5">위치</h2>
              <PlaceMap
                region={region}
                places={[place]}
                selectedId={place.contentid}
                onSelect={() => {}}
              />
            </>
          )}

        </article>
      )}
    </div>
  )
}
