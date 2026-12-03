import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api.js'
import { categories, categoryOf } from '../categories.js'
import { photoCredit } from '../credit.js'
import { findRegion } from '../regions.js'

// 서버 응답(일정 상세)을 화면 상태로 바꾼다. Day 번호는 1부터 다시 매긴다.
function toState(plan, nextKey) {
  return plan.days.map((d, i) => ({
    day: i + 1,
    stops: d.stops.map((s) => ({ ...s, key: nextKey() })),
  }))
}

// 일정 편집(/:slug/plans/new · /:slug/plans/:id). 순서는 ↑ ↓ 버튼으로 바꾼다.
export default function PlanEdit() {
  const { slug, id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const region = findRegion(slug)

  const keyRef = useRef(0)
  const nextKey = () => ++keyRef.current

  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState('') // '' = 정하지 않음
  const [days, setDays] = useState([{ day: 1, stops: [] }])
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  // 장소 고르는 패널
  const [pickerDay, setPickerDay] = useState(null) // 열린 Day 번호 (null = 닫힘)
  const [type, setType] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!region) return
    let ignore = false
    setLoading(true)
    Promise.all([api('/api/places'), id ? api(`/api/plans/${id}`) : null])
      .then(([placeData, plan]) => {
        if (ignore) return
        setPlaces(placeData)
        if (plan) {
          setTitle(plan.title)
          setStartDate(plan.start_date ?? '')
          setDays(toState(plan, nextKey))
        }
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
  }, [region, id])

  const filtered = useMemo(() => {
    const q = query.trim()
    return places.filter(
      (p) =>
        (type === '' || p.contenttypeid === type) &&
        (q === '' || p.title.includes(q)),
    )
  }, [places, type, query])

  // ---- 편집 동작 (모두 불변 업데이트) ----
  function changeStops(day, fn) {
    setDays((prev) => prev.map((d) => (d.day === day ? { ...d, stops: fn(d.stops) } : d)))
  }

  function addStop(day, place) {
    changeStops(day, (stops) => [
      ...stops,
      {
        key: nextKey(),
        contentid: place.contentid,
        title: place.title,
        addr1: place.addr1,
        contenttypeid: place.contenttypeid,
        firstimage: place.firstimage,
        cpyrhtDivCd: place.cpyrhtDivCd,
        time: '',
        memo: '',
      },
    ])
  }

  function updateStop(day, key, patch) {
    changeStops(day, (stops) => stops.map((s) => (s.key === key ? { ...s, ...patch } : s)))
  }

  function removeStop(day, key) {
    changeStops(day, (stops) => stops.filter((s) => s.key !== key))
  }

  function moveStop(day, index, delta) {
    changeStops(day, (stops) => {
      const next = [...stops]
      const to = index + delta
      if (to < 0 || to >= next.length) return stops
      ;[next[index], next[to]] = [next[to], next[index]]
      return next
    })
  }

  function addDay() {
    setDays((prev) => [...prev, { day: prev.length + 1, stops: [] }])
  }

  function removeDay(day) {
    const target = days.find((d) => d.day === day)
    if (target.stops.length > 0 && !confirm(`Day ${day}의 장소 ${target.stops.length}곳이 함께 삭제됩니다. 계속할까요?`)) {
      return
    }
    setDays((prev) =>
      prev.filter((d) => d.day !== day).map((d, i) => ({ ...d, day: i + 1 })),
    )
    setPickerDay(null)
  }

  async function save() {
    setMessage('')
    setError('')
    if (!title.trim()) {
      setError('일정 제목을 입력해 주세요.')
      return
    }
    const body = JSON.stringify({
      title,
      start_date: startDate || null,
      days: days.map((d) => ({
        day: d.day,
        stops: d.stops.map((s) => ({ time: s.time, contentid: s.contentid, memo: s.memo })),
      })),
    })
    setSaving(true)
    try {
      if (id) {
        await api(`/api/plans/${id}`, { method: 'PUT', body })
        setMessage('저장했습니다.')
      } else {
        const plan = await api('/api/plans', { method: 'POST', body })
        navigate(`/${slug}/plans/${plan.id}`, { replace: true, state: { saved: true } })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // 새 일정을 저장하고 넘어왔을 때 안내 문구
  useEffect(() => {
    if (location.state?.saved) setMessage('저장했습니다.')
  }, [id])

  if (!region) return <Navigate to="/" replace />

  return (
    <div className="container-fluid py-3">
      <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
        <Link to={`/${slug}/plans`} className="btn btn-sm btn-outline-secondary">
          <i className="bi bi-arrow-left me-1"></i>내 일정
        </Link>
        <input
          type="text"
          className="form-control flex-grow-1"
          style={{ maxWidth: 420 }}
          placeholder="일정 제목"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="일정 제목"
        />
        <input
          type="date"
          className="form-control w-auto"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="시작 날짜"
        />
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving || loading}>
          {saving ? '저장 중...' : '저장'}
        </button>
      </div>

      {loading && <p className="text-muted">불러오는 중...</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}

      {!loading && (
        <div className="row g-3">
          <div className={pickerDay ? 'col-lg-7' : 'col-12'}>
            {days.map((d) => (
              <div key={d.day} className="card mb-3">
                <div className="card-header d-flex align-items-center justify-content-between">
                  <strong>Day {d.day}</strong>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setPickerDay(pickerDay === d.day ? null : d.day)}
                    >
                      <i className="bi bi-plus-lg me-1"></i>장소 추가
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeDay(d.day)}
                      disabled={days.length === 1}
                    >
                      Day 삭제
                    </button>
                  </div>
                </div>
                <ul className="list-group list-group-flush">
                  {d.stops.length === 0 && (
                    <li className="list-group-item text-muted small">
                      아직 담은 장소가 없습니다. "장소 추가"를 눌러 보세요.
                    </li>
                  )}
                  {d.stops.map((s, i) => {
                    const c = categoryOf(s.contenttypeid)
                    return (
                      <li key={s.key} className="list-group-item">
                        <div className="d-flex gap-2 align-items-start flex-wrap">
                          <div className="flex-grow-1" style={{ minWidth: 180 }}>
                            <a
                              href={`/${slug}/places/${s.contentid}`}
                              target="_blank"
                              rel="noreferrer"
                              className="fw-semibold text-decoration-none"
                            >
                              <span className="me-1">{c.emoji}</span>
                              {s.title}
                            </a>
                            <div className="small text-muted">{s.addr1}</div>
                          </div>
                          <input
                            type="time"
                            className="form-control form-control-sm w-auto"
                            value={s.time}
                            onChange={(e) => updateStop(d.day, s.key, { time: e.target.value })}
                            aria-label="시간"
                          />
                          <div className="btn-group btn-group-sm">
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => moveStop(d.day, i, -1)}
                              disabled={i === 0}
                              aria-label="위로"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary"
                              onClick={() => moveStop(d.day, i, 1)}
                              disabled={i === d.stops.length - 1}
                              aria-label="아래로"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => removeStop(d.day, s.key)}
                            >
                              삭제
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          className="form-control form-control-sm mt-2"
                          placeholder="메모"
                          value={s.memo}
                          onChange={(e) => updateStop(d.day, s.key, { memo: e.target.value })}
                          aria-label="메모"
                        />
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
            <button type="button" className="btn btn-outline-secondary" onClick={addDay}>
              <i className="bi bi-plus-lg me-1"></i>Day 추가
            </button>
          </div>

          {pickerDay && (
            <div className="col-lg-5">
              <div className="card">
                <div className="card-header d-flex align-items-center justify-content-between">
                  <strong>Day {pickerDay}에 장소 추가</strong>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setPickerDay(null)}
                    aria-label="닫기"
                  ></button>
                </div>
                <div className="card-body">
                  <div className="d-flex gap-2 mb-2">
                    <select
                      className="form-select form-select-sm w-auto"
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      aria-label="카테고리"
                    >
                      <option value="">전체</option>
                      {Object.entries(categories).map(([cid, c]) => (
                        <option key={cid} value={cid}>
                          {c.emoji} {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="search"
                      className="form-control form-control-sm"
                      placeholder="이름으로 찾기"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      aria-label="이름 검색"
                    />
                  </div>
                  <div className="small text-muted mb-2">
                    {places.length}곳 중 {filtered.length}곳
                  </div>
                  {filtered.length === 0 ? (
                    <p className="text-muted text-center py-4">조건에 맞는 장소가 없습니다.</p>
                  ) : (
                    <ul className="list-group overflow-auto" style={{ maxHeight: '65vh' }}>
                      {filtered.map((p) => {
                        const c = categoryOf(p.contenttypeid)
                        return (
                          <li key={p.contentid} className="list-group-item d-flex gap-2 align-items-start">
                            <div className="flex-grow-1">
                              <div className="fw-semibold">
                                <span className="me-1">{c.emoji}</span>
                                {p.title}
                              </div>
                              <div className="small text-muted">{p.addr1}</div>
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
                                <figcaption className="text-muted" style={{ fontSize: 9 }}>
                                  {photoCredit(p.cpyrhtDivCd)}
                                </figcaption>
                              </figure>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary flex-shrink-0"
                              onClick={() => addStop(pickerDay, p)}
                            >
                              추가
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
