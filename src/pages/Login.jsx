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
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#f3f4f6', padding: '20px' }}>
      <div style={{ backgroundColor: 'white', padding: '30px 25px', borderRadius: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', width: '100%', maxWidth: '400px' }}>
        
        {/* Ikon & Judul */}
        <div style={{ textAlign: 'center', marginBottom: '25px' }}>
          <div style={{ display: 'inline-flex', backgroundColor: '#eff6ff', padding: '15px', borderRadius: '50%', marginBottom: '15px' }}>
            {/* Ikon Lokasi SVG */}
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: '800', color: '#1e293b', margin: 0 }}>Absensi Online</h1>
        </div>
        
        {/* Panduan Singkat */}
        <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', padding: '15px', borderRadius: '12px', marginBottom: '25px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 'bold', color: '#0369a1', margin: '0 0 8px 0' }}>📢 Panduan Singkat</h4>
          <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#0c4a6e', lineHeight: 1.5 }}>
            <li><b>Masukkan NIP</b> dan password.</li>
            <li><b>Lokasi:</b> Pastikan GPS aktif di area kantor.</li>
            <li><b>Keamanan:</b> 1 Akun hanya untuk 1 HP.</li>
          </ul>
        </div>

        {error && <p style={{ color: '#ef4444', textAlign: 'center', marginBottom: '15px', fontSize: '13px', fontWeight: 'bold' }}>{error}</p>}
        
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input type="text" placeholder="Masukkan NIP" value={nip} onChange={(e) => setNip(e.target.value)} style={{ padding: '14px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', fontSize: '14px' }} />
          <input type="password" placeholder="Masukkan Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ padding: '14px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', fontSize: '14px' }} />
          <button type="submit" disabled={loading} style={{ backgroundColor: '#2563eb', color: 'white', padding: '14px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px', marginTop: '10px' }}>
            {loading ? 'Memproses...' : 'Masuk Sistem'}
          </button>
        </form>
      </div>
    </div>
  );
}