import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ nama: 'Karyawan', nip: '-' });

  useEffect(() => {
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
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      {/* Header Biru */}
      <div style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', padding: '40px 20px 60px 20px', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', color: 'white' }}>
        <p style={{ fontSize: '12px', textTransform: 'uppercase', opacity: 0.8 }}>Hello, {user.nama}!</p>
        <h1 style={{ fontSize: '22px', fontWeight: 'bold', marginTop: '5px' }}>NIP: {user.nip}</h1>
      </div>

      {/* Kartu Melayang */}
      <div style={{ backgroundColor: 'white', margin: '-40px 20px 20px 20px', padding: '20px', borderRadius: '16px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', position: 'relative', zIndex: 10 }}>
        <p style={{ fontWeight: 'bold', color: '#1e293b' }}>Jangan lupa absen hari ini! ✨</p>
      </div>

      {/* Grid Menu */}
      <div style={{ padding: '0 20px' }}>
        <h2 style={{ textAlign: 'center', fontSize: '16px', fontWeight: 'bold', marginBottom: '20px', color: '#1e293b' }}>What do you want to do today?</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px 10px', textAlign: 'center' }}>
          
          <div onClick={() => navigate('/attendance')} style={{ cursor: 'pointer' }}>
            <div style={{ backgroundColor: 'white', width: '60px', height: '60px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', fontSize: '24px' }}>⏱️</div>
            <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Attendance</span>
          </div>

          <div style={{ cursor: 'not-allowed', opacity: 0.5 }}>
            <div style={{ backgroundColor: 'white', width: '60px', height: '60px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', fontSize: '24px' }}>📅</div>
            <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Leave</span>
          </div>

          <div style={{ cursor: 'not-allowed', opacity: 0.5 }}>
            <div style={{ backgroundColor: 'white', width: '60px', height: '60px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', fontSize: '24px' }}>💵</div>
            <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Payslip</span>
          </div>

          <div onClick={handleLogout} style={{ cursor: 'pointer' }}>
            <div style={{ backgroundColor: '#fee2e2', width: '60px', height: '60px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', fontSize: '24px' }}>🚪</div>
            <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#ef4444' }}>Logout</span>
          </div>

        </div>
      </div>
    </div>
  );
}