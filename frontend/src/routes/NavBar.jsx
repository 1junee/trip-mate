import { Link, NavLink } from 'react-router'

// 모든 화면 위에 붙는 네비바. 높이를 56px로 고정해 홈 화면(Home.css)이 그만큼 뺀 높이를 쓴다.
export default function NavBar() {
  const linkClass = ({ isActive }) => 'nav-link' + (isActive ? ' active fw-semibold' : '')

  return (
    <nav
      className="navbar navbar-expand navbar-dark px-3"
      style={{ height: 56, background: '#3b2a1a' }}
    >
      <Link to="/" className="navbar-brand">
        🏯 경주 여행 도우미
      </Link>
      <ul className="navbar-nav ms-auto">
        <li className="nav-item">
          <NavLink to="/" end className={linkClass}>
            <i className="bi bi-map me-1"></i>지도
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/gyeongju/chat" className={linkClass}>
            <i className="bi bi-chat-dots me-1"></i>채팅
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/gyeongju/plan" className={linkClass}>
            <i className="bi bi-stars me-1"></i>AI 플랜
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/gyeongju/search" className={linkClass}>
            <i className="bi bi-stars me-1"></i>유사도 검색
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/gyeongju/plans" className={linkClass}>
            <i className="bi bi-calendar-check me-1"></i>내 일정
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}
