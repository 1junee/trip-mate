import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api } from '../api.js'
import PlaceCard from './PlaceCard.jsx'

export default function Search() {
    const { slug } = useParams()
    const navigate = useNavigate()
    const [query, setQuery] = useState('')
    const [places, setPlaces] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function send(e) {
        e.preventDefault()
        const q = query.trim()
        if (!q || loading) return

        setLoading(true)
        setError('')
        setPlaces(null)
        try {
            const params = new URLSearchParams({ q })
            setPlaces(await api(`/api/similar?${params}`))
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="container">
            <h1>유사도 검색</h1>
            <form className="d-flex gap-2 mb-3" onSubmit={send}>
                <input
                    type="search"
                    className="form-control"
                    aria-label="장소 검색어"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value)
                    }}
                />
                <button type="submit" className="btn btn-primary text-nowrap" disabled={loading || !query.trim()}>
                    찾기
                </button>
            </form>

            {loading && <p role="status">검색 중...</p>}
            {error && <p className="alert alert-danger" role="alert">{error}</p>}
            {places?.length === 0 && (
                <p className="text-muted text-center py-4">조건에 맞는 장소가 없습니다.</p>
            )}
            {places?.length > 0 && (
                <ul className="list-group overflow-auto" style={{ maxHeight: '70vh' }}>
                    {places.map((place) => (
                        <PlaceCard
                            key={place.contentid}
                            place={place}
                            slug={slug}
                            onSelect={(id) => navigate(`/${slug}/places/${id}`)}
                        />
                    ))}
                </ul>
            )}
        </div>
    )
}
