import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const email = `${nip}@agungtex.com`;

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("NIP atau password salah");
    } else {
      // Cek Device ID, Profile, dll di sini (mirip app.js sebelumnya)
      navigate('/dashboard'); // Pindah ke halaman Dashboard
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-sm bg-white p-6 rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold text-center mb-6">Login Karyawan</h1>
        {error && <p className="text-red-500 text-sm mb-4 text-center">{error}</p>}
        
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input 
            type="text" 
            placeholder="Masukkan NIP" 
            className="p-3 border rounded-xl"
            value={nip} onChange={(e) => setNip(e.target.value)}
          />
          <input 
            type="password" 
            placeholder="Password" 
            className="p-3 border rounded-xl"
            value={password} onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="bg-blue-600 text-white p-3 rounded-xl font-bold hover:bg-blue-700">
            Masuk Sistem
          </button>
        </form>
      </div>
    </div>
  );
}