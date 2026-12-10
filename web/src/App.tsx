import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Print from './pages/Print';
import Track from './pages/Track';
import Admin from './pages/Admin';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/print" element={<Print />} />
      <Route path="/track" element={<Track />} />
      <Route path="/admin" element={<Admin />} />
    </Routes>
  );
}
