import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ nama: 'Karyawan', nip: '-' });
  const [tanggal, setTanggal] = useState('');

  useEffect(() => {
    // Format tanggal hari ini
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    setTanggal(new Date().toLocaleDateString("id-ID", options));

    // Ambil data user yang login
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        const { data: profile } = await supabase.from('users').select('nama, nip').eq('id', user.id).single();
        if (profile) setUser(profile);
      }
    });
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f4f7fb', display: 'flex', flexDirection: 'column' }}>
      
      {/* ========================================== */}
      {/* HEADER BIRU MELENGKUNG                     */}
      {/* ========================================== */}
      <div style={{ 
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', 
        padding: '25px 20px 70px 20px', 
        borderBottomLeftRadius: '24px', 
        borderBottomRightRadius: '24px', 
        color: 'white',
        position: 'relative'
      }}>
        {/* Top Bar (Logo, Icon Settings, Notif, Profil) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
          <div style={{ fontSize: '20px', fontWeight: '900', letterSpacing: '1px' }}>DigiSME</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '18px', cursor: 'pointer' }}>⚙️</span>
            <span style={{ fontSize: '18px', cursor: 'pointer' }}>🔔</span>
            {/* Avatar Bulat */}
            <div style={{ width: '35px', height: '35px', borderRadius: '50%', backgroundColor: '#e2e8f0', overflow: 'hidden', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="avatar" style={{ width: '100%', height: '100%' }} />
            </div>
          </div>
        </div>

        {/* Sapaan */}
        <p style={{ fontSize: '14px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', margin: 0 }}>
          HALO, {user.nama}!
        </p>
        <p style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px' }}>Karyawan Aktif</p>
      </div>

      {/* ========================================== */}
      {/* KARTU MELAYANG (BANNER INFORMASI)          */}
      {/* ========================================== */}
      <div style={{ 
        backgroundColor: 'white', 
        margin: '-45px 20px 20px 20px', 
        padding: '20px', 
        borderRadius: '16px', 
        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'relative',
        zIndex: 10
      }}>
        <div>
          <p style={{ fontWeight: '900', fontSize: '16px', color: '#1e293b', margin: 0 }}>{tanggal}</p>
          <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Horee! Hari ini hari gajian! Beri hadiah untuk dirimu 🎉</p>
        </div>
        <div style={{ fontSize: '30px' }}>🎉</div>
        <button style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>✕</button>
      </div>

      {/* ========================================== */}
      {/* GRID MENU FITUR                            */}
      {/* ========================================== */}
      <div style={{ padding: '0 20px', flex: 1 }}>
        <h2 style={{ textAlign: 'center', fontSize: '16px', fontWeight: 'bold', marginBottom: '25px', color: '#1e293b' }}>
          Mau absen apa hari ini?
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '25px 10px', textAlign: 'center' }}>
          
          {/* 1. ABSENSI */}
          <div onClick={() => navigate('/attendance')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ 
              backgroundColor: '#f8fafc', width: '65px', height: '65px', borderRadius: '50%', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
              border: '1px solid #e2e8f0'
            }}>
              {/* Ikon SVG Jam/Absensi */}
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Absensi</span>
          </div>

          {/* 2. CUTI */}
          <div onClick={() => alert('Fitur Cuti sedang dalam pengembangan.')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ 
              backgroundColor: '#f8fafc', width: '65px', height: '65px', borderRadius: '50%', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
              border: '1px solid #e2e8f0'
            }}>
              {/* Ikon SVG Kalender/Cuti */}
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Cuti</span>
          </div>

          {/* 3. GAJI */}
          <div onClick={() => alert('Fitur Gaji sedang dalam pengembangan.')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ 
              backgroundColor: '#f8fafc', width: '65px', height: '65px', borderRadius: '50%', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
              border: '1px solid #e2e8f0'
            }}>
              {/* Ikon SVG Uang/Gaji */}
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="6" width="20" height="12" rx="2"></rect>
                <circle cx="12" cy="12" r="2"></circle>
                <path d="M6 12h.01M18 12h.01"></path>
              </svg>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Gaji</span>
          </div>

        </div>

        {/* Tombol Logout (Diletakkan di bawah, terpisah dari Grid) */}
        <div style={{ marginTop: '40px', textAlign: 'center' }}>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#ef4444', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>
            Keluar Akun
          </button>
        </div>
      </div>

      {/* ========================================== */}
      {/* FOOTER BANNER "REFER & EARN" (Opsional)    */}
      {/* ========================================== */}
      <div style={{ 
        backgroundColor: '#0f2b5b', margin: '20px', borderRadius: '16px', 
        padding: '20px', display: 'flex', alignItems: 'center', gap: '15px', color: 'white'
      }}>
        <div style={{ fontSize: '30px' }}>📢</div>
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 'bold', fontSize: '14px', margin: 0 }}>Ajak Rekan Kerja</p>
          <p style={{ fontSize: '11px', opacity: 0.8, marginTop: '2px' }}>Sebarkan aplikasi ini dan dapatkan hadiah!</p>
        </div>
        <button style={{ backgroundColor: '#f59e0b', border: 'none', padding: '8px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', color: 'white' }}>
          Undang
        </button>
      </div>

    </div>
  );
}