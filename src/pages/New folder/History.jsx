import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import BottomNav from '../components/BottomNav';
import { useToast, ToastContainer } from '../components/Toast';

export default function History() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [isDark] = useState(localStorage.getItem('theme') === 'dark');
  const [loading, setLoading] = useState(true);
  const [riwayat, setRiwayat] = useState([]);
  const [filterBulan, setFilterBulan] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // State untuk Statistik
  const [stats, setStats] = useState({ hadir: 0, terlambat: 0, pulangCepat: 0 });

  useEffect(() => {
    const fetchRiwayat = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/');

      // Ambil data berdasarkan bulan yang dipilih
      const startDate = new Date(`${filterBulan}-01T00:00:00`);
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0, 23, 59, 59);

      const { data, error } = await supabase
        .from('absensi')
        .select('*')
        .eq('uid', session.user.id)
        .gte('waktu', startDate.toISOString())
        .lte('waktu', endDate.toISOString())
        .order('waktu', { ascending: false });

      if (!error && data) {
        setRiwayat(data);

        // Hitung statistik
        let hadir = new Set();
        let terlambat = 0;
        let pulangCepat = 0;

        data.forEach(item => {
          const dateStr = new Date(item.waktu).toDateString();
          if (item.type === 'in') hadir.add(dateStr);
          if (item.status_masuk === 'Terlambat') terlambat++;
          if (item.status_pulang === 'Pulang Cepat') pulangCepat++;
        });

        setStats({
          hadir: hadir.size,
          terlambat,
          pulangCepat
        });
      }
      setLoading(false);
    };

    fetchRiwayat();
  }, [filterBulan, navigate]);

  // Warna Tema
  const bgApp = isDark ? '#0f172a' : '#f8fafc';
  const bgCard = isDark ? '#1e293b' : '#ffffff';
  const textMain = isDark ? '#f8fafc' : '#1e293b';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const borderColor = isDark ? '#334155' : '#f1f5f9';

  // Kelompokkan riwayat berdasarkan tanggal
  const groupedRiwayat = riwayat.reduce((acc, curr) => {
    const date = new Date(curr.waktu).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (!acc[date]) acc[date] = [];
    acc[date].push(curr);
    return acc;
  }, {});

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: bgApp,
      fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto',
      paddingBottom: '80px', position: 'relative'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
        padding: '24px 20px', color: 'white',
        borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px',
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', position: 'relative' }}>
          <button onClick={() => navigate('/dashboard')} style={{
            background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
            width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
            display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '16px'
          }}>←</button>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>Riwayat Absensi</h1>
            <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Rekap kehadiran Anda</p>
          </div>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        {/* FILTER BULAN */}
        <div style={{ marginBottom: '16px' }}>
          <input
            type="month"
            value={filterBulan}
            onChange={(e) => setFilterBulan(e.target.value)}
            style={{
              width: '100%', padding: '14px 16px', borderRadius: '14px',
              border: `1px solid ${borderColor}`, outline: 'none', fontSize: '14px',
              backgroundColor: bgCard, color: textMain, fontWeight: '600',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
            }}
          />
        </div>

        {/* STATISTIK */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '24px' }}>
          <div style={{ background: bgCard, padding: '12px 10px', borderRadius: '14px', border: `1px solid ${borderColor}`, textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', color: '#10b981' }}>{stats.hadir}</div>
            <div style={{ fontSize: '10px', fontWeight: '600', color: textMuted, marginTop: '2px' }}>Hadir</div>
          </div>
          <div style={{ background: bgCard, padding: '12px 10px', borderRadius: '14px', border: `1px solid ${borderColor}`, textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', color: '#ef4444' }}>{stats.terlambat}</div>
            <div style={{ fontSize: '10px', fontWeight: '600', color: textMuted, marginTop: '2px' }}>Terlambat</div>
          </div>
          <div style={{ background: bgCard, padding: '12px 10px', borderRadius: '14px', border: `1px solid ${borderColor}`, textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: '900', color: '#f59e0b' }}>{stats.pulangCepat}</div>
            <div style={{ fontSize: '10px', fontWeight: '600', color: textMuted, marginTop: '2px' }}>Pulang Cepat</div>
          </div>
        </div>

        {/* LIST RIWAYAT */}
        <h3 style={{ fontSize: '14px', fontWeight: '700', color: textMain, margin: '0 0 12px 0' }}>Detail Kehadiran</h3>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ width: '30px', height: '30px', border: `3px solid ${borderColor}`, borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            <p style={{ fontSize: '12px', color: textMuted }}>Memuat data...</p>
          </div>
        ) : Object.keys(groupedRiwayat).length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '40px', background: bgCard,
            borderRadius: '16px', border: `1px dashed ${borderColor}`
          }}>
            <span style={{ fontSize: '32px', opacity: 0.5 }}>📭</span>
            <p style={{ fontSize: '13px', color: textMuted, marginTop: '8px' }}>Belum ada riwayat di bulan ini.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(groupedRiwayat).map(([tanggal, items]) => (
              <div key={tanggal}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: textMuted, marginBottom: '8px', paddingLeft: '4px' }}>
                  {tanggal}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {items.map((item, idx) => (
                    <div key={idx} style={{
                      background: bgCard, padding: '12px 16px', borderRadius: '12px',
                      border: `1px solid ${borderColor}`, display: 'flex',
                      justifyContent: 'space-between', alignItems: 'center'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '8px', height: '36px', borderRadius: '4px',
                          background: item.type === 'in' ? '#10b981' : '#ef4444'
                        }} />
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: '700', color: textMain }}>
                            {item.type === 'in' ? 'Check-In' : 'Check-Out'}
                          </div>
                          <div style={{ fontSize: '11px', color: textMuted, marginTop: '2px' }}>
                            {new Date(item.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                          </div>
                        </div>
                      </div>
                      {/* Status Tags */}
                      <div>
                        {item.status_masuk === 'Terlambat' && (
                          <span style={{ fontSize: '10px', background: '#fee2e2', color: '#991b1b', padding: '4px 8px', borderRadius: '8px', fontWeight: '700' }}>Terlambat</span>
                        )}
                        {item.status_pulang === 'Pulang Cepat' && (
                          <span style={{ fontSize: '10px', background: '#fef3c7', color: '#92400e', padding: '4px 8px', borderRadius: '8px', fontWeight: '700' }}>Pulang Cepat</span>
                        )}
                        {!item.status_masuk && !item.status_pulang && (
                          <span style={{ fontSize: '10px', background: '#d1fae5', color: '#065f46', padding: '4px 8px', borderRadius: '8px', fontWeight: '700' }}>Tepat Waktu</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav isDark={isDark} />
    </div>
  );
}