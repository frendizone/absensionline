import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ nama: 'Karyawan', nip: '-', role: 'staff' });
  const [waktu, setWaktu] = useState(new Date());
  const [isDark, setIsDark] = useState(localStorage.getItem('theme') === 'dark');
  
  // State untuk status absen hari ini
  const [statusAbsen, setStatusAbsen] = useState({ in: false, out: false });

  useEffect(() => {
    // 1. Efek Jam Realtime
    const timer = setInterval(() => setWaktu(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // 2. Efek Dark Mode
    if (isDark) {
      document.body.style.backgroundColor = '#0f172a';
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.style.backgroundColor = '#f8fafc';
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    // 3. Ambil Data User & Cek Absen Hari Ini
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // Ambil profil
      const { data: profile } = await supabase.from('users').select('nama, nip, role').eq('id', session.user.id).single();
      if (profile) setUser(profile);

      // Cek apakah sudah absen hari ini
      const today = new Date(); today.setHours(0,0,0,0);
      const { data: absen } = await supabase.from('absensi')
        .select('type')
        .eq('uid', session.user.id)
        .gte('waktu', today.toISOString());
      
      if (absen) {
        setStatusAbsen({
          in: absen.some(a => a.type === 'in'),
          out: absen.some(a => a.type === 'out')
        });
      }
    };
    fetchData();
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
  const jamStr = waktu.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // Warna Tema
  const bgApp = isDark ? '#0f172a' : '#f8fafc';
  const bgCard = isDark ? '#1e293b' : '#ffffff';
  const textMain = isDark ? '#f8fafc' : '#1e293b';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const shadow = isDark ? '0 4px 6px -1px rgba(0,0,0,0.5)' : '0 4px 6px -1px rgba(0,0,0,0.05)';

  return (
    // Container utama: max-width 480px (HP), height 100dvh, overflow hidden
    <div style={{ 
      maxWidth: '480px', margin: '0 auto', height: '100dvh', 
      display: 'flex', flexDirection: 'column', 
      backgroundColor: bgApp, fontFamily: 'Inter, sans-serif', position: 'relative', overflow: 'hidden'
    }}>
      
      {/* ========================================== */}
      {/* HEADER BIRU                                */}
      {/* ========================================== */}
      <div style={{ 
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)', 
        padding: '30px 20px 40px 20px', 
        borderBottomLeftRadius: '30px', borderBottomRightRadius: '30px', 
        color: 'white', flexShrink: 0
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '600', margin: 0, letterSpacing: '0.5px', textTransform: 'uppercase', opacity: 0.9 }}>
              Selamat {sapaan}, {user.nama}!
            </p>
            <h1 style={{ fontSize: '20px', fontWeight: '800', marginTop: '4px', margin: 0 }}>NIP: {user.nip}</h1>
          </div>
          
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {(user.role === 'admin' || user.role === 'hr') && (
              <button onClick={() => navigate('/admin')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '6px 10px', borderRadius: '8px', fontWeight: '700', fontSize: '11px', cursor: 'pointer' }}>
                Admin
              </button>
            )}
            <button onClick={() => setIsDark(!isDark)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '14px' }}>
              {isDark ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* KARTU MELAYANG (INFO TANGGAL & JAM)        */}
      {/* ========================================== */}
      <div style={{ 
        backgroundColor: bgCard, margin: '-20px 20px 20px 20px', padding: '16px 20px', borderRadius: '16px', 
        boxShadow: shadow, display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10, flexShrink: 0
      }}>
                <div>
          <p style={{ fontWeight: '600', fontSize: '13px', color: textMuted, margin: 0 }}>
            {tanggalStr}
          </p>
          <p style={{ fontSize: '18px', color: textMain, fontWeight: '800', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
            {jamStr} <span style={{ fontSize: '12px', color: '#3b82f6', fontWeight: '600' }}>WIB</span>
          </p>
        </div>
        {/* Indikator Status Absen */}
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '11px', color: textMuted, display: 'block', marginBottom: '2px' }}>Status Hari Ini</span>
          <span style={{ 
            fontSize: '12px', fontWeight: '700', 
            color: statusAbsen.in && statusAbsen.out ? '#10b981' : statusAbsen.in ? '#f59e0b' : '#ef4444' 
          }}>
            {statusAbsen.in && statusAbsen.out ? 'Selesai' : statusAbsen.in ? 'Bekerja' : 'Belum Absen'}
          </span>
        </div>
      </div>

      {/* ========================================== */}
      {/* GRID MENU FITUR                            */}
      {/* ========================================== */}
      <div style={{ padding: '0 20px', flex: 1, overflowY: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px 10px', textAlign: 'center', paddingBottom: '100px' }}>
          
          {/* Absensi */}
          <div onClick={() => navigate('/attendance')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: bgCard, width: '55px', height: '55px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px', boxShadow: shadow, border: `1px solid ${isDark ? '#334155' : '#f1f5f9'}` }}>
              <span style={{ fontSize: '24px' }}>⏱️</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '600', color: textMain }}>Absensi</span>
          </div>

          {/* Cuti */}
          <div onClick={() => alert('Fitur Cuti segera hadir!')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: bgCard, width: '55px', height: '55px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px', boxShadow: shadow, border: `1px solid ${isDark ? '#334155' : '#f1f5f9'}` }}>
              <span style={{ fontSize: '24px' }}>📅</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '600', color: textMain }}>Cuti</span>
          </div>

          {/* Gaji */}
          <div onClick={() => alert('Fitur Gaji segera hadir!')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: bgCard, width: '55px', height: '55px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px', boxShadow: shadow, border: `1px solid ${isDark ? '#334155' : '#f1f5f9'}` }}>
              <span style={{ fontSize: '24px' }}>💵</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '600', color: textMain }}>Gaji</span>
          </div>

          {/* Logout */}
          <div onClick={handleLogout} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ backgroundColor: isDark ? '#451a1a' : '#fee2e2', width: '55px', height: '55px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '6px', boxShadow: shadow, border: `1px solid ${isDark ? '#7f1d1d' : '#fecaca'}` }}>
              <span style={{ fontSize: '24px' }}>🚪</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#ef4444' }}>Keluar</span>
          </div>

        </div>
      </div>

      {/* ========================================== */}
      {/* TOMBOL PINTASAN CEPAT (FINGER) MELAYANG    */}
      {/* ========================================== */}
      <div style={{ 
        position: 'absolute', bottom: '30px', left: 0, right: 0, 
        display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' 
      }}>
        <button 
          onClick={() => navigate('/attendance')}
          style={{ 
            pointerEvents: 'auto', width: '65px', height: '65px', borderRadius: '50%', 
            backgroundColor: '#2563eb', border: `4px solid ${bgApp}`, 
            color: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center',
            boxShadow: '0 8px 20px rgba(37, 99, 235, 0.4)', transition: 'transform 0.1s'
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.92)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
      </div>

    </div>
  );
}