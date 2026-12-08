import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function IzinCuti() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [riwayat, setRiwayat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  const [managers, setManagers] = useState([]);

  // Form State
  const [jenis, setJenis] = useState('Izin');
  const [tglMulai, setTglMulai] = useState('');
  const [tglSelesai, setTglSelesai] = useState('');
  const [alasan, setAlasan] = useState('');
  const [approverId, setApproverId] = useState('');
  const [fileSurat, setFileSurat] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchRiwayat();
    fetchManagers();
  }, []);

  // --- LOGIKA HITUNG DURASI HARI (TANPA HARI MINGGU) ---
  const hitungHariKerja = (startDate, endDate) => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) return 0;

    let count = 0;
    let current = new Date(start);
    while (current <= end) {
      const day = current.getDay();
      if (day !== 0) count++; // 0 = Minggu
      current.setDate(current.getDate() + 1);
    }
    return count;
  };

  const durasiHari = useMemo(() => {
    return hitungHariKerja(tglMulai, tglSelesai);
  }, [tglMulai, tglSelesai]);

  const fetchManagers = async () => {
    const { data } = await supabase.from('users')
      .select('id, nama, role')
      .in('role', ['manager', 'hr'])
      .order('nama');
    if (data) setManagers(data);
  };

  const fetchRiwayat = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    
    const { data } = await supabase.from('izin_cuti')
      .select('*')
      .eq('uid', session.user.id)
      .order('created_at', { ascending: false });
      
    if (data) setRiwayat(data);
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!tglMulai || !tglSelesai || !alasan || !approverId) {
      return showToast('Lengkapi semua data termasuk Assign To!', 'warning');
    }
    if (jenis === 'Sakit' && !fileSurat) {
      return showToast('Wajib melampirkan surat dokter untuk pengajuan Sakit!', 'warning');
    }
    if (durasiHari === 0) {
      return showToast('Tanggal yang dipilih tidak valid atau hanya berisi hari Minggu.', 'warning');
    }

    setSubmitLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    let uploadedUrl = null;

    if (jenis === 'Sakit' && fileSurat) {
      const fileExt = fileSurat.name.split('.').pop();
      const fileName = `${session.user.id}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('surat_dokter')
        .upload(fileName, fileSurat);

      if (uploadError) {
        showToast('Gagal upload surat: ' + uploadError.message, 'error');
        setSubmitLoading(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('surat_dokter')
        .getPublicUrl(fileName);
      
      uploadedUrl = publicUrlData.publicUrl;
    }

    const { error } = await supabase.from('izin_cuti').insert({
      uid: session.user.id,
      jenis,
      tanggal_mulai: tglMulai,
      tanggal_selesai: tglSelesai,
      alasan,
      approver_id: approverId,
      status_manager: 'Pending',
      status_hrd: 'Pending',
      surat_dokter_url: uploadedUrl
    });

    if (error) {
      showToast('Gagal mengajukan: ' + error.message, 'error');
    } else {
      showToast('Pengajuan berhasil dikirim!', 'success');
      setShowForm(false);
      setTglMulai(''); setTglSelesai(''); setAlasan(''); setApproverId(''); setFileSurat(null);
      fetchRiwayat();
    }
    setSubmitLoading(false);
  };

  const renderStatus = (item) => {
    if (item.status_manager === 'Ditolak' || item.status_hrd === 'Ditolak') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#fee2e2', color: '#991b1b' }}>Ditolak</span>;
    }
    if (item.status_manager === 'Pending') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#fef3c7', color: '#92400e' }}>Pending Manager</span>;
    }
    if (item.status_manager === 'Disetujui' && item.status_hrd === 'Pending') {
      return <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: '#dbeafe', color: '#1e40af' }}>Menunggu HRD</span>;
    }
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
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Izin & Cuti</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Ajukan dan pantau status</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>
          {showForm ? 'Tutup' : '+ Ajukan'}
        </button>
      </div>

      <div style={{ padding: '20px' }}>
        {/* FORM PENGAJUAN */}
        {showForm && (
          <form onSubmit={handleSubmit} style={{ background: 'white', padding: '20px', borderRadius: '16px', marginBottom: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '16px', color: '#1e293b' }}>Form Pengajuan</h3>
            
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Jenis Pengajuan</label>
              <select value={jenis} onChange={(e) => setJenis(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <option value="Izin">Izin (Keperluan Mendadak)</option>
                <option value="Sakit">Sakit (Butuh Surat Dokter)</option>
                <option value="Cuti Tahunan">Cuti Tahunan</option>
              </select>
            </div>

            {jenis === 'Sakit' && (
              <div style={{ marginBottom: '12px', background: '#fef2f2', padding: '12px', borderRadius: '8px', border: '1px dashed #fca5a5' }}>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#b91c1c', display: 'block', marginBottom: '4px' }}>
                  Upload Surat Dokter (Wajib)
                </label>
                <input type="file" accept="image/*,.pdf" onChange={(e) => setFileSurat(e.target.files[0])} style={{ width: '100%', fontSize: '12px', color: '#475569' }} required />
              </div>
            )}

            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Assign To (Atasan/Manager)</label>
              <select value={approverId} onChange={(e) => setApproverId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc' }} required>
                <option value="" disabled>Pilih Atasan yang menyetujui...</option>
                {managers.map(m => (
                  <option key={m.id} value={m.id}>{m.nama} ({m.role.toUpperCase()})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Mulai</label>
                <input type="date" value={tglMulai} onChange={(e) => setTglMulai(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} required />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Selesai</label>
                <input type="date" value={tglSelesai} onChange={(e) => setTglSelesai(e.target.value)} min={tglMulai} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} required />
              </div>
            </div>

            {durasiHari > 0 && (
              <div style={{ background: '#eff6ff', padding: '8px 12px', borderRadius: '8px', marginBottom: '16px', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '16px' }}>📅</span>
                <div style={{ fontSize: '12px', fontWeight: '600', color: '#1e40af' }}>
                  Total Durasi: {durasiHari} Hari Kerja
                  <span style={{ fontSize: '10px', fontWeight: '400', display: 'block', color: '#3b82f6' }}>(Hari Minggu tidak dihitung)</span>
                </div>
              </div>
            )}

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Alasan / Keterangan</label>
              <textarea value={alasan} onChange={(e) => setAlasan(e.target.value)} rows="3" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', resize: 'none' }} placeholder="Tulis alasan..." required />
            </div>

            <button type="submit" disabled={submitLoading || durasiHari === 0} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: 'none', background: (submitLoading || durasiHari === 0) ? '#94a3b8' : '#2563eb', color: 'white', fontWeight: 'bold', cursor: (submitLoading || durasiHari === 0) ? 'not-allowed' : 'pointer' }}>
              {submitLoading ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </form>
        )}

        {/* RIWAYAT */}
        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Riwayat Pengajuan</h3>
        {loading ? (
          <div style={{ textAlign: 'center', color: '#64748b' }}>Memuat...</div>
        ) : riwayat.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Belum ada pengajuan.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {riwayat.map((r, i) => {
              const durasiRiwayat = hitungHariKerja(r.tanggal_mulai, r.tanggal_selesai);

              return (
                <div key={i} style={{ background: 'white', padding: '14px 16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>
                        {r.jenis} <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>({durasiRiwayat} Hari)</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        {new Date(r.tanggal_mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} - {new Date(r.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                      </div>
                    </div>
                    {renderStatus(r)}
                  </div>
                  
                  {/* TAMPILKAN CATATAN MANAGER & HRD DI SINI */}
                  {(r.catatan_manager || r.catatan_hrd) && (
                    <div style={{ marginTop: '12px', background: '#f8fafc', padding: '10px', borderRadius: '8px', borderLeft: '3px solid #cbd5e1' }}>
                      {r.catatan_manager && (
                        <div style={{ fontSize: '11px', color: '#475569', marginBottom: r.catatan_hrd ? '6px' : 0 }}>
                          <b>Catatan Manager:</b> <span style={{ fontStyle: 'italic' }}>"{r.catatan_manager}"</span>
                        </div>
                      )}
                      {r.catatan_hrd && (
                        <div style={{ fontSize: '11px', color: '#475569' }}>
                          <b>Catatan HRD:</b> <span style={{ fontStyle: 'italic' }}>"{r.catatan_hrd}"</span>
                        </div>
                      )}
                    </div>
                  )}

                  {r.surat_dokter_url && (
                    <a href={r.surat_dokter_url} target="_blank" rel="noreferrer" style={{ fontSize: '11px', color: '#2563eb', display: 'inline-block', marginTop: '8px', textDecoration: 'underline' }}>
                      📄 Lihat Surat Dokter
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}