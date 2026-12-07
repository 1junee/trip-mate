import { Link } from 'react-router'
import { categoryOf } from '../categories.js'
import { photoCredit } from '../credit.js'

export default function PlaceCard({ place, slug, selected = false, onSelect }) {
    const category = categoryOf(place.contenttypeid)

    return (
        <li
            id={`place-${place.contentid}`}
            className={
                'list-group-item list-group-item-action d-flex gap-2 align-items-start' +
                (selected ? ' active' : '')
            }
            role="button"
            tabIndex={0}
            onClick={() => onSelect(place.contentid)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(place.contentid)
                }
            }}
        >
            <span
                className="rounded-circle flex-shrink-0 mt-1"
                style={{ width: 12, height: 12, background: category.color, border: '2px solid #3b2a1a' }}
                aria-hidden="true"
            />
            <div className="flex-grow-1 min-w-0">
                <div className="fw-semibold">
                    <span className="me-1">{category.emoji}</span>
                    {place.title}
                </div>
                <div className="small opacity-75">{place.addr1}</div>
                <Link
                    to={`/${slug}/places/${place.contentid}`}
                    className="small"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                >
                    자세히 보기
                </Link>
            </div>
            {place.firstimage && (
                <figure className="m-0 flex-shrink-0 text-end" style={{ width: 72 }}>
                    <img
                        src={place.firstimage}
                        alt={place.title}
                        loading="lazy"
                        width="72"
                        height="54"
                        className="rounded"
                        style={{ objectFit: 'cover' }}
                        onError={(e) => {
                            // 이미지가 깨지면 사진과 출처를 함께 숨긴다.
                            e.currentTarget.parentElement.style.display = 'none'
                        }}
                    />
                    <figcaption className="opacity-75" style={{ fontSize: 9 }}>
                        {photoCredit(place.cpyrhtDivCd)}
                    </figcaption>
                </figure>
            )}
        </li>
    )
}
