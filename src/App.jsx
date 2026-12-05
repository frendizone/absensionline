import { useState } from 'react';
import { supabase } from './lib/supabaseClient';

function App() {
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const email = `${nip}@agungtex.com`;

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("NIP atau password salah");
      setLoading(false);
    } else {
      alert("Login Berhasil! (Langkah selanjutnya: Pindah ke Dashboard)");
      setLoading(false);
      // Nanti kita akan arahkan ke halaman Dashboard di sini
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f3f4f6' }}>
      <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '30px', fontSize: '24px', fontWeight: 'bold' }}>Login Karyawan</h1>
        
        {error && <p style={{ color: 'red', textAlign: 'center', marginBottom: '15px' }}>{error}</p>}
        
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input 
            type="text" 
            placeholder="Masukkan NIP" 
            value={nip} 
            onChange={(e) => setNip(e.target.value)}
            style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }}
          />
          <input 
            type="password" 
            placeholder="Masukkan Password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ccc' }}
          />
          <button 
            type="submit" 
            disabled={loading}
            style={{ backgroundColor: '#2563eb', color: 'white', padding: '12px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {loading ? 'Memproses...' : 'Masuk Sistem'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;