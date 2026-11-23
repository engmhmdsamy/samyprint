import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Track from './pages/Track';
import Admin from './pages/Admin';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/track" element={<Track />} />
      <Route path="/admin" element={<Admin />} />
    </Routes>
  );
}
