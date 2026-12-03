import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { api } from '../api.js'
import { findRegion } from '../regions.js'

// 내 일정 목록: 카드를 누르면 편집, 삭제 버튼, 새 일정 만들기.
export default function PlanList() {
  const { slug } = useParams()
  const region = findRegion(slug)

  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    try {
      setPlans(await api('/api/plans'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (region) load()
  }, [region])

  async function remove(plan) {
    if (!confirm(`"${plan.title}" 일정을 삭제할까요?`)) return
    try {
      await api(`/api/plans/${plan.id}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  if (!region) return <Navigate to="/" replace />

  return (
    <div className="container py-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h4 m-0">
          <span className="me-2">🗓️</span>내 일정
        </h1>
        <Link to={`/${slug}/plans/new`} className="btn btn-sm btn-primary">
          <i className="bi bi-plus-lg me-1"></i>새 일정 만들기
        </Link>
      </div>

      {loading && <p className="text-muted">불러오는 중...</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {!loading && !error && plans.length === 0 && (
        <p className="text-muted text-center py-5">아직 만든 일정이 없습니다.</p>
      )}

      <div className="list-group">
        {plans.map((p) => (
          <div
            key={p.id}
            className="list-group-item d-flex align-items-center justify-content-between"
          >
            <Link
              to={`/${slug}/plans/${p.id}`}
              className="text-decoration-none text-reset flex-grow-1"
            >
              <div className="fw-semibold">{p.title}</div>
              <div className="small text-muted">
                장소 {p.stop_count}곳 · {new Date(p.created_at).toLocaleDateString('ko-KR')}
              </div>
            </Link>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={() => remove(p)}
            >
              <i className="bi bi-trash me-1"></i>삭제
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
