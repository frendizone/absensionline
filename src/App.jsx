import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import AdminRekap from './pages/AdminRekap';
import AdminKaryawan from './pages/AdminKaryawan';
import AdminKaryawanForm from './pages/AdminKaryawanForm';
import AdminApproval from './pages/AdminApproval';
import AdminJadwal from './pages/AdminJadwal';
import AdminManajemenShift from './pages/AdminManajemenShift';
import AdminGroupShift from './pages/AdminGroupShift';
import AdminMasterShift from './pages/AdminMasterShift';
import AdminShiftScheduling from './pages/AdminShiftScheduling';
import AdminFixedShift from './pages/AdminFixedShift';
import AdminPengguna from './pages/AdminPengguna';
import AdminDivisi from './pages/AdminDivisi';
import AdminSettings from './pages/AdminSettings';
import AdminImportExport from './pages/AdminImportExport';
import BuatSPL from './pages/BuatSPL';
import ManagerApproval from './pages/ManagerApproval';
import HRDApproval from './pages/HRDApproval';
import History from './pages/History';
import Placeholder from './pages/Placeholder';
import Jadwal from './pages/Jadwal';
import IzinCuti from './pages/IzinCuti';
import Lembur from './pages/Lembur';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/attendance" element={<Attendance />} />
        
        <Route path="/admin/rekap" element={<AdminRekap />} />
        <Route path="/admin/karyawan" element={<AdminKaryawan />} />
        <Route path="/admin/karyawan/tambah" element={<AdminKaryawanForm />} />
        <Route path="/admin/karyawan/edit/:id" element={<AdminKaryawanForm />} />
        <Route path="/admin/divisi" element={<AdminDivisi />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/admin/approval" element={<AdminApproval />} />
        <Route path="/admin/jadwal" element={<AdminJadwal />} />
        <Route path="/admin/shift" element={<AdminManajemenShift />} />
        <Route path="/admin/shift/group" element={<AdminGroupShift />} />
        <Route path="/admin/shift" element={<AdminManajemenShift />} />
        <Route path="/admin/shift/master" element={<AdminMasterShift />} />
        <Route path="/admin/shift/scheduling" element={<AdminShiftScheduling />} />
        <Route path="/admin/shift/fixed" element={<AdminFixedShift />} />
        <Route path="/admin/pengguna" element={<AdminPengguna />} />
        <Route path="/admin/buat-spl" element={<BuatSPL />} />
        <Route path="/admin/karyawan/import-export" element={<AdminImportExport />} />

        <Route path="/manager/approval" element={<ManagerApproval />} />
        <Route path="/hrd/approval" element={<HRDApproval />} />
          
        <Route path="/history" element={<History />} />
        
        {/* Rute Fitur Baru */}
        <Route path="/jadwal" element={<Jadwal />} />
        <Route path="/izin-cuti" element={<IzinCuti />} />
        <Route path="/lembur" element={<Lembur />} />
        
        <Route path="/profile" element={<Placeholder title="Profil Saya" icon="👤" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}