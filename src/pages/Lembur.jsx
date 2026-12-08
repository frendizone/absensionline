import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function Lembur() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [riwayat, setRiwayat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Form State
  const [tanggal, setTanggal] = useState('');
  const [durasi, setDurasi] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchRiwayat();
  }, []);

  const fetchRiwayat = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    
    // Ambil data terbaru berdasarkan uid (id user)
    const { data } = await supabase.from('lembur')
      .select('*')
      .eq('uid', session.user.id)
      .order('created_at', { ascending: false });
      
    if (data) setRiwayat(data);
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tanggal || !durasi || !keterangan) return showToast('Lengkapi semua data!', 'warning');
    setSubmitLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    
    // Insert ke database sesuai struktur tabel baru
    const { error } = await supabase.from('lembur').insert({
      uid: session.user.id,
      requested_by: session.user.id, 
      tanggal,
      durasi_jam: parseFloat(durasi),
      keterangan,
      status_manager: 'Pending',
      status_hrd: 'Pending'
    });

    if (error) {
      showToast('Gagal mengajukan: ' + error.message, 'error');
    } else {
      showToast('Pengajuan lembur berhasil dikirim!', 'success');
      setShowForm(false);
      setTanggal(''); setDurasi(''); setKeterangan('');
      fetchRiwayat();
    }
    setSubmitLoading(false);
  };

  // --- FUNGSI TAMPILAN STATUS (BERJENJANG) ---
  const renderStatus = (item) => {
    // Jika Ditolak
    if (item.status_manager === 'Ditolak' || item.status_hrd === 'Ditolak') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#fee2e2', color: '#991b1b' }}>Ditolak</span>;
    }
    // Menunggu Manager
    if (item.status_manager === 'Pending') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#fef3c7', color: '#92400e' }}>Pending Manager</span>;
    }
    // Manager sudah setuju, menunggu HRD
    if (item.status_manager === 'Disetujui' && item.status_hrd === 'Pending') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#dbeafe', color: '#1e40af' }}>Menunggu HRD</span>;
    }
    // Disetujui penuh (oleh HRD)
    if (item.status_hrd === 'Disetujui') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#d1fae5', color: '#065f46' }}>Disetujui</span>;
    }
    return null;
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Lembur</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Ajukan jam kerja tambahan</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>
          {showForm ? 'Tutup' : '+ Ajukan'}
        </button>
      </div>

      <div style={{ padding: '20px' }}>
        {/* FORM PENGAJUAN */}
        {showForm && (
          <form onSubmit={handleSubmit} style={{ background: 'white', padding: '20px', borderRadius: '16px', marginBottom: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Form Lembur</h3>
            
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Tanggal Lembur</label>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px', marginTop: '4px' }} required />

            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Durasi (Jam)</label>
            <input type="number" step="0.5" min="0.5" value={durasi} onChange={(e) => setDurasi(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px', marginTop: '4px' }} placeholder="Contoh: 2 atau 1.5" required />

            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Keterangan Pekerjaan</label>
            <textarea value={keterangan} onChange={(e) => setKeterangan(e.target.value)} rows="3" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '16px', marginTop: '4px', resize: 'none' }} placeholder="Tulis target pekerjaan yang diselesaikan..." required />

            <button type="submit" disabled={submitLoading} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: submitLoading ? 'not-allowed' : 'pointer' }}>
              {submitLoading ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </form>
        )}

        {/* RIWAYAT */}
        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Riwayat Lembur</h3>
        {loading ? (
          <div style={{ textAlign: 'center', color: '#64748b' }}>Memuat...</div>
        ) : riwayat.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Belum ada pengajuan lembur.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {riwayat.map((r, i) => (
              <div key={i} style={{ background: 'white', padding: '14px 16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1, paddingRight: '10px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>
                    {new Date(r.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    Durasi: {r.durasi_jam} Jam
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                    "{r.keterangan}"
                  </div>
                </div>
                {/* TAMPILAN STATUS BERJENJANG */}
                <div style={{ flexShrink: 0 }}>
                  {renderStatus(r)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}