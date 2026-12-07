import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Diretoria from './pages/Diretoria';
import Jogador from './pages/Jogador';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/diretoria" element={<Diretoria />} />
        <Route path="/jogador" element={<Jogador />} />
      </Routes>
    </BrowserRouter>
  );
}