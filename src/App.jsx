import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import Admin from './pages/Admin'; // Halaman utama admin
import AdminRekap from './pages/AdminRekap'; // Halaman baru
import AdminKaryawan from './pages/AdminKaryawan'; // Halaman baru
import History from './pages/History';
import Placeholder from './pages/Placeholder';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/attendance" element={<Attendance />} />
        
        {/* Rute Admin dipisah-pisah */}
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/rekap" element={<AdminRekap />} />
        <Route path="/admin/karyawan" element={<AdminKaryawan />} />
        
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Placeholder title="Profil Saya" icon="👤" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}