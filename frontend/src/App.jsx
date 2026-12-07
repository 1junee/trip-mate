import { Navigate, Route, Routes } from 'react-router'
import Home from './routes/Home.jsx'
import PlaceDetail from './routes/PlaceDetail.jsx'
import NavBar from './routes/NavBar.jsx'
import Region from './routes/Region.jsx'
import Chat from './routes/Chat.jsx'
import Plan from './routes/Plan.jsx'
import PlanList from './routes/PlanList.jsx'
import PlanEdit from './routes/PlanEdit.jsx'
import Search from './routes/Search.jsx'

export default function App() {
  return (
    <>
      <NavBar />
      <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/:slug" element={<Region />} />
      <Route path="/:slug/places/:contentid" element={<PlaceDetail />} />
      <Route path="/:slug/chat" element={<Chat />} />
      <Route path="/:slug/plan" element={<Plan />} />
      <Route path="/:slug/plans" element={<PlanList />} />
      <Route path="/:slug/plans/new" element={<PlanEdit />} />
      <Route path="/:slug/plans/:id" element={<PlanEdit />} />
      <Route path="/:slug/search" element={<Search />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
