import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api } from '../api.js'

// AI 일정 → 내 일정 요청(PlanSaveIn)으로 바꾼다. (spec/plan_manual.md)
// - day는 AI가 준 번호가 겹쳐도 400이 나지 않게 1부터 다시 매긴다
// - 시간은 서버 컬럼이 10자라서 "09:00" 꼴일 때만 넣고, 아니면 메모 앞에 붙여 잃지 않게 한다
// - reason(이유)은 memo가 된다
function toMyPlan(plan, startDate) {
  return {
    title: plan.title,
    start_date: startDate || null,
    days: plan.days.map((d, i) => ({
      day: i + 1,
      stops: d.stops.map((s) => {
        const time = s.time ?? ''
        const isClock = /^\d{2}:\d{2}$/.test(time)
        const memo = isClock || !time ? s.reason : `${time} · ${s.reason}`
        return { time: isClock ? time : '', contentid: s.contentid, memo }
      }),
    })),
  }
}

function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default function SaveToMyPlans({ plan }) {
  const { slug = 'gyeongju' } = useParams()
  const navigate = useNavigate()
  const [startDate, setStartDate] = useState(today())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setSaving(true)
    setError('')
    try {
      const saved = await api('/api/plans', {
        method: 'POST',
        body: JSON.stringify(toMyPlan(plan, startDate)),
      })
      navigate(`/${slug}/plans/${saved.id}`)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="d-flex align-items-center gap-2 flex-wrap my-3">
      <label className="small text-muted" htmlFor="plan-start-date">
        시작 날짜
      </label>
      <input
        id="plan-start-date"
        type="date"
        className="form-control form-control-sm w-auto"
        value={startDate}
        onChange={(e) => setStartDate(e.target.value)}
      />
      <button type="button" className="btn btn-sm btn-primary" onClick={save} disabled={saving}>
        {saving ? '담는 중...' : '내 일정으로 담기'}
      </button>
      {error && (
        <span className="text-danger small" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
