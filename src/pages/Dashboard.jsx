import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ nama: 'Karyawan', nip: '-', role: 'staff' });
  const [waktu, setWaktu] = useState(new Date());
  
  // State untuk dark mode
  const [darkMode, setDarkMode] = useState(localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    // Efek untuk jam realtime
    const timer = setInterval(() => setWaktu(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Simpan tema ke localStorage
    if (darkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

    useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        return navigate('/'); // Tendang ke login jika belum masuk
      }
      
      const { data: profile } = await supabase
        .from('users')
        .select('nama, nip, role')
        .eq('id', session.user.id)
        .single();
        
      if (profile) setUser(profile);
    });
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  // --- LOGIKA SAPAAN OTOMATIS ---
  const jam = waktu.getHours();
  let sapaan = "Malam";
  if (jam >= 4 && jam < 11) sapaan = "Pagi";
  else if (jam >= 11 && jam < 15) sapaan = "Siang";
  else if (jam >= 15 && jam < 18) sapaan = "Sore";

  // --- LOGIKA FORMAT TANGGAL & JAM ---
  const tanggalStr = waktu.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const jamStr = waktu.toLocaleTimeString("id-ID", { hour12: false });

  // Tema warna dasar (menyesuaikan dark mode)
  const isDark = darkMode;
  const bgMain = isDark ? '#0f172a' : '#f4f7fb';
  const bgCard = isDark ? '#1e293b' : '#ffffff';
  const textMain = isDark ? '#f8fafc' : '#1e293b';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: bgMain, display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif', transition: '0.3s' }}>
      
      {/* ========================================== */}
      {/* HEADER BIRU                                */}
      {/* ========================================== */}
      <div style={{ 
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)', 
        padding: '30px 20px 60px 20px', 
        borderBottomLeftRadius: '30px', 
        borderBottomRightRadius: '30px', 
        color: 'white',
        position: 'relative'
      }}>
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: '14px', fontWeight: '600', margin: 0, letterSpacing: '1px', textTransform: 'uppercase' }}>
              Selamat {sapaan}, {user.nama}!
            </p>
            <h1 style={{ fontSize: '22px', fontWeight: '900', marginTop: '5px' }}>NIP: {user.nip}</h1>
          </div>
          
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {/* Tombol Admin (Hanya muncul jika role admin) */}
            {(user.role === 'admin' || user.role === 'hr') && (
              <button onClick={() => navigate('/admin')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
                👨‍💼 Admin
              </button>
            )}
            {/* Tombol Tema */}
            <button onClick={() => setDarkMode(!darkMode)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '35px', height: '35px', borderRadius: '50%', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '16px' }}>
              {darkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* KARTU MELAYANG (INFO TANGGAL & JAM)        */}
      {/* ========================================== */}
      <div style={{ 
        backgroundColor: bgCard, margin: '-40px 20px 20px 20px', padding: '20px', borderRadius: '20px', 
        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10
      }}>
        <div>
          <p style={{ fontWeight: '800', fontSize: '16px', color: textMain, margin: 0 }}>{tanggalStr}</p>
          <p style={{ fontSize: '14px', color: '#3b82f6', fontWeight: 'bold', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {jamStr} WIB
          </p>
        </div>
        <div style={{ fontSize: '30px' }}>✨</div>
      </div>

      {/* ========================================== */}
      {/* GRID MENU                                  */}
      {/* ========================================== */}
      <div style={{ padding: '0 20px', flex: 1 }}>
        <h2 style={{ textAlign: 'center', fontSize: '16px', fontWeight: 'bold', marginBottom: '25px', color: textMain }}>
          Dashboard
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px 15px', textAlign: 'center' }}>
          
          {/* Attendance */}
          <div onClick={() => navigate('/attendance')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: bgCard, width: '65px', height: '65px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
              <span style={{ fontSize: '28px' }}>⏱️</span>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: textMain }}>Absensi</span>
          </div>

          {/* Leave */}
          <div onClick={() => alert('Fitur Cuti segera hadir!')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: bgCard, width: '65px', height: '65px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
              <span style={{ fontSize: '28px' }}>📅</span>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: textMain }}>Cuti</span>
          </div>

          {/* Payslip */}
          <div onClick={() => alert('Fitur Gaji segera hadir!')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: bgCard, width: '65px', height: '65px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
              <span style={{ fontSize: '28px' }}>💵</span>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: textMain }}>Gaji</span>
          </div>

          {/* Logout (di-grid) */}
          <div onClick={handleLogout} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: '#fee2e2', width: '65px', height: '65px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
              <span style={{ fontSize: '28px' }}>🚪</span>
            </div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#ef4444' }}>Keluar</span>
          </div>

        </div>
      </div>

      {/* ========================================== */}
      {/* TOMBOL PINTASAN CEPAT (FINGER)             */}
      {/* ========================================== */}
      <div style={{ textAlign: 'center', padding: '30px 20px 40px 20px' }}>
        <button 
          onClick={() => navigate('/attendance')}
          style={{ 
            width: '75px', height: '75px', borderRadius: '50%', backgroundColor: '#2563eb', 
            border: '5px solid ' + (isDark ? '#334155' : '#e2e8f0'), 
            color: 'white', fontSize: '32px', cursor: 'pointer', 
            display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto',
            boxShadow: '0 10px 20px rgba(37, 99, 235, 0.3)',
            transition: '0.2s'
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.95)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          title="Mulai Absen Cepat"
        >
          {/* Ikon Sidik Jari (Fingerprint) */}
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"></path>
            <path d="M14 13.12c0 2.38 0 6.38-1 8.88"></path>
            <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"></path>
            <path d="M2 12a10 10 0 0 1 18-6"></path>
            <path d="M2 16h.01"></path>
            <path d="M21.8 16c.2-2 .131-5.354 0-6"></path>
            <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"></path>
            <path d="M8.65 22c.21-.66.45-1.32.57-2"></path>
            <path d="M9 6.8a6 6 0 0 1 9 5.2v2"></path>
          </svg>
        </button>
        <p style={{ marginTop: '15px', fontSize: '13px', fontWeight: 'bold', color: textMain }}>Mulai Absen Cepat</p>
      </div>

    </div>
  );
}