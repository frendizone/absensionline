import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DashboardKaryawan from './pages/DashboardKaryawan';
import Attendance from './pages/Attendance';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<DashboardKaryawan />} />
        <Route path="/attendance" element={<Attendance />} />
        {/* Nanti tambahkan route admin di sini */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}