import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const email = `${nip}@agungtex.com`;
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("NIP atau password salah");
      setLoading(false);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    // Container utama: Memastikan pas di 100% layar HP dan mencegah scroll body
    <div style={{ 
      minHeight: '100dvh', // Menggunakan dvh agar pas di browser HP
      width: '100%', 
      backgroundColor: '#f8fafc', 
      display: 'flex', 
      flexDirection: 'column',
      justifyContent: 'center', 
      alignItems: 'center',
      padding: '24px',
      fontFamily: 'Inter, system-ui, sans-serif',
      boxSizing: 'border-box'
    }}>
      
      {/* Kartu Login */}
      <div style={{ 
        width: '100%', 
        maxWidth: '380px', 
        backgroundColor: '#ffffff', 
        padding: '32px 24px', 
        borderRadius: '24px', 
        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.01)' 
      }}>
        
        {/* Ikon & Judul */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ 
            display: 'inline-flex', 
            backgroundColor: '#eff6ff', 
            padding: '16px', 
            borderRadius: '50%', 
            marginBottom: '16px' 
          }}>
            {/* Ikon Lokasi SVG */}
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#1e293b', margin: 0, letterSpacing: '-0.5px' }}>
            Absensi Online
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', marginTop: '8px' }}>
            Silakan masuk ke akun Anda
          </p>
        </div>
        
        {/* Panduan Singkat */}
        <div style={{ 
          backgroundColor: '#f0f9ff', 
          border: '1px solid #bae6fd', 
          padding: '16px', 
          borderRadius: '12px', 
          marginBottom: '24px' 
        }}>
          <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0369a1', margin: '0 0 8px 0' }}>
            📢 Panduan Singkat
          </h4>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#0c4a6e', lineHeight: 1.6 }}>
            <li><b>Masukkan NIP</b> dan password.</li>
            <li><b>Lokasi:</b> Pastikan GPS aktif di area kantor.</li>
            <li><b>Keamanan:</b> 1 Akun hanya untuk 1 HP.</li>
          </ul>
        </div>

        {error && (
          <div style={{ 
            backgroundColor: '#fef2f2', border: '1px solid #fecaca', padding: '10px', 
            borderRadius: '8px', marginBottom: '16px', textAlign: 'center' 
          }}>
            <p style={{ color: '#ef4444', fontSize: '13px', fontWeight: '600', margin: 0 }}>{error}</p>
          </div>
        )}
        
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '6px' }}>NIP Karyawan</label>
            <input 
              type="text" 
              placeholder="Contoh: 2024001" 
              value={nip} 
              onChange={(e) => setNip(e.target.value)} 
              style={{ 
                width: '100%', padding: '14px', borderRadius: '12px', 
                border: '1px solid #cbd5e1', outline: 'none', fontSize: '15px', 
                backgroundColor: '#f8fafc', boxSizing: 'border-box', transition: '0.2s'
              }} 
            />
          </div>
          
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '6px' }}>Password</label>
            <input 
              type="password" 
              placeholder="Masukkan Password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              style={{ 
                width: '100%', padding: '14px', borderRadius: '12px', 
                border: '1px solid #cbd5e1', outline: 'none', fontSize: '15px', 
                backgroundColor: '#f8fafc', boxSizing: 'border-box', transition: '0.2s'
              }} 
            />
          </div>
          
          <button 
            type="submit" 
            disabled={loading} 
            style={{ 
              backgroundColor: loading ? '#94a3b8' : '#2563eb', 
              color: 'white', padding: '16px', borderRadius: '12px', 
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer', 
              fontWeight: '700', fontSize: '16px', marginTop: '8px',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.2)',
              transition: '0.2s'
            }}
          >
            {loading ? 'Memproses...' : 'Masuk Sistem'}
          </button>
        </form>
      </div>
      
      {/* Footer Text */}
      <p style={{ marginTop: '24px', fontSize: '12px', color: '#94a3b8' }}>
        &copy; {new Date().getFullYear()} PT Agung Tex. All rights reserved.
      </p>
    </div>
  );
}