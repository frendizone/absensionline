import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function Admin() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [dataAbsensi, setDataAbsensi] = useState([]);
  const [dataKaryawan, setDataKaryawan] = useState([]);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { showToast('Sesi habis', 'warning'); return navigate('/'); }

      const { data: profile } = await supabase.from('users')
        .select('role').eq('id', session.user.id).single();

      if (profile?.role !== 'admin') {
        showToast('Akses ditolak', 'error');
        return navigate('/dashboard');
      }
      setRole(profile.role);
      fetchData();
    };
    checkSession();
  }, [navigate]);

  const fetchData = async () => {
    setLoading(true);
    const { data: absensi } = await supabase.from('absensi')
      .select('*, users(nama, nip)').order('waktu', { ascending: false }).limit(50);
    const { data: karyawan } = await supabase.from('users').select('*');
    if (absensi) setDataAbsensi(absensi);
    if (karyawan) setDataKaryawan(karyawan);
    setLoading(false);
  };

  const handleLogout = async () => {
    if (!confirm('Keluar dari akun admin?')) return;
    await supabase.auth.signOut();
    navigate('/');
  };

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return {
      totalKaryawan: dataKaryawan.length,
      hadirHariIni: new Set(dataAbsensi.filter(h => h.type === 'in' && new Date(h.waktu).toISOString().startsWith(todayStr)).map(h => h.users?.nip)).size,
      terlambat: dataAbsensi.filter(h => h.status_masuk === 'Terlambat' && new Date(h.waktu).toISOString().startsWith(todayStr)).length,
      locked: dataKaryawan.filter(u => u.device_id).length,
    };
  }, [dataKaryawan, dataAbsensi]);

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f4f7fb',
      fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER ADMIN */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)',
        padding: '24px 20px', color: 'white',
        borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px',
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>Pusat Admin</h1>
            <p style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px', margin: 0 }}>
              Login sebagai <b>{role.toUpperCase()}</b>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => navigate('/dashboard')} style={{
              background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
              padding: '8px 12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px'
            }}>🏠</button>
            <button onClick={handleLogout} style={{
              background: 'rgba(239,68,68,0.9)', border: 'none', color: 'white',
              padding: '8px 12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px'
            }}>Keluar</button>
          </div>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        {/* Statistik Ringkas */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '24px' }}>
          <MiniStat label="Total Karyawan" value={stats.totalKaryawan} icon="👥" color="#3b82f6" />
          <MiniStat label="Hadir Hari Ini" value={stats.hadirHariIni} icon="✅" color="#10b981" />
          <MiniStat label="Terlambat" value={stats.terlambat} icon="⏰" color="#ef4444" />
          <MiniStat label="Device Terkunci" value={stats.locked} icon="🔒" color="#f59e0b" />
        </div>

        <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', marginBottom: '12px' }}>Menu Manajemen</h3>
        
        {/* Grid Menu Admin */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          <MenuAdminCard 
            icon="📋" title="Rekap Absensi" desc="Lihat log kehadiran"
            onClick={() => navigate('/admin/rekap')} color="#eff6ff" iconColor="#2563eb"
          />
          <MenuAdminCard 
            icon="👥" title="Data Karyawan" desc="Kelola akun & device"
            onClick={() => navigate('/admin/karyawan')} color="#ecfdf5" iconColor="#10b981"
          />
          <MenuAdminCard 
            icon="⚙️" title="Pengaturan" desc="Jam kerja & radius"
            onClick={() => showToast('Fitur Pengaturan segera hadir!', 'info')} color="#fef2f2" iconColor="#ef4444"
          />
          <MenuAdminCard 
            icon="📊" title="Laporan" desc="Export & statistik"
            onClick={() => showToast('Fitur Laporan segera hadir!', 'info')} color="#fffbeb" iconColor="#f59e0b"
          />
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, color }) {
  return (
    <div style={{
      background: 'white', padding: '14px', borderRadius: '14px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '16px' }}>{icon}</span>
        <span style={{ fontSize: '20px', fontWeight: '900', color }}>{value}</span>
      </div>
      <div style={{ fontSize: '10.5px', color: '#64748b', fontWeight: '600' }}>{label}</div>
    </div>
  );
}

function MenuAdminCard({ icon, title, desc, onClick, color, iconColor }) {
  return (
    <div onClick={onClick} style={{
      background: 'white', padding: '16px', borderRadius: '16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)', cursor: 'pointer',
      display: 'flex', flexDirection: 'column', gap: '10px'
    }}>
      <div style={{
        width: '40px', height: '40px', borderRadius: '12px',
        background: color, display: 'flex', justifyContent: 'center',
        alignItems: 'center', fontSize: '20px'
      }}>{icon}</div>
      <div>
        <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{title}</div>
        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{desc}</div>
      </div>
    </div>
  );
}