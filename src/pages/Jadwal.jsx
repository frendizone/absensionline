import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function Jadwal() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [jadwal, setJadwal] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJadwal = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // Ambil jadwal bulan ini
      const startMonth = new Date(); startMonth.setDate(1);
      const { data, error } = await supabase.from('jadwal')
        .select('*')
        .eq('uid', session.user.id)
        .gte('tanggal', startMonth.toISOString().split('T')[0])
        .order('tanggal', { ascending: true });

      if (!error && data) setJadwal(data);
      setLoading(false);
    };
    fetchJadwal();
  }, [navigate]);

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Jadwal Kerja</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Shift bulan ini</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Memuat jadwal...</div>
        ) : jadwal.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8' }}>
            Belum ada jadwal untuk bulan ini.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {jadwal.map((j, i) => (
              <div key={i} style={{ background: 'white', padding: '16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b' }}>
                    {new Date(j.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    {j.shift === 'Libur' ? 'Libur / OFF' : `Shift ${j.shift} (${j.jam_masuk} - ${j.jam_pulang})`}
                  </div>
                </div>
                <div style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: '700', background: j.shift === 'Libur' ? '#f1f5f9' : '#eff6ff', color: j.shift === 'Libur' ? '#64748b' : '#2563eb' }}>
                  {j.shift}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}