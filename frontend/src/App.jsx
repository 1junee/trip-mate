import { Navigate, Route, Routes } from 'react-router'
import Home from './routes/Home.jsx'
import PlaceDetail from './routes/PlaceDetail.jsx'
import Region from './routes/Region.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/:slug" element={<Region />} />
      <Route path="/:slug/places/:contentid" element={<PlaceDetail />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
