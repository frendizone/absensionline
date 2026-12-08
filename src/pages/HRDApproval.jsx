import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function HRDApproval() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [activeTab, setActiveTab] = useState('izin'); // 'izin' atau 'spl'
  const [loading, setLoading] = useState(true);
  
  const [dataIzin, setDataIzin] = useState([]);
  const [dataSpl, setDataSpl] = useState([]);

  // State untuk Modal Catatan
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [actionType, setActionType] = useState(''); // 'Disetujui' atau 'Ditolak'
  const [catatan, setCatatan] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => { 
    fetchData(); 
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    // 1. Ambil Izin/Cuti yang SUDAH disetujui Manager
    const { data: izin } = await supabase.from('izin_cuti')
      .select('*, users!izin_cuti_uid_fkey(nama, nip, bagian)')
      .eq('status_manager', 'Disetujui')
      .eq('status_hrd', 'Pending')
      .order('created_at', { ascending: false });
      
    // 2. Ambil SPL yang SUDAH disetujui Manager
    const { data: spl } = await supabase.from('spl')
      .select('*, users!spl_created_by_fkey(nama)')
      .eq('status_manager', 'Disetujui')
      .eq('status_hrd', 'Pending')
      .order('created_at', { ascending: false });

    if (izin) setDataIzin(izin);
    if (spl) setDataSpl(spl);
    setLoading(false);
  };

  // Buka Modal Saat Tombol Diklik
  const openActionModal = (item, type, action) => {
    setSelectedItem({ ...item, tableType: type });
    setActionType(action);
    setCatatan('');
    setShowModal(true);
  };

  // Proses Simpan Verifikasi
  const handleProcessAction = async (e) => {
    e.preventDefault();
    if (!catatan.trim()) return showToast('Catatan verifikasi wajib diisi!', 'warning');
    
    setSubmitLoading(true);
    const { data: { session } } = await supabase.auth.getSession();

    const updateData = { 
      status_hrd: actionType,
      catatan_hrd: catatan,
      verified_by_hr: session.user.id 
    };

    const table = selectedItem.tableType === 'izin' ? 'izin_cuti' : 'spl';
    const { error } = await supabase.from(table).update(updateData).eq('id', selectedItem.id);

    if (error) {
      showToast('Gagal: ' + error.message, 'error');
    } else {
      showToast(`Berhasil di-${actionType.toLowerCase()}!`, 'success');
      setShowModal(false);
      
      // Hilangkan dari list
      if (table === 'izin_cuti') setDataIzin(prev => prev.filter(item => item.id !== selectedItem.id));
      else setDataSpl(prev => prev.filter(item => item.id !== selectedItem.id));
    }
    setSubmitLoading(false);
  };

  // --- RENDER CARD IZIN ---
  const renderCardIzin = (item) => (
    <div key={item.id} style={{ background: 'white', padding: '16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: '4px solid #3b82f6', marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>{item.users?.nama}</div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>{item.users?.nip} · {item.users?.bagian}</div>
        </div>
        <span style={{ fontSize: '10px', background: '#dbeafe', color: '#1e40af', padding: '4px 8px', borderRadius: '8px', fontWeight: '700', height: 'fit-content' }}>
          Verifikasi HRD
        </span>
      </div>
      <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', marginBottom: '12px', fontSize: '12px', color: '#334155' }}>
        <div style={{ fontWeight: '700', color: '#2563eb', marginBottom: '4px' }}>{item.jenis}</div>
        <div>📅 {new Date(item.tanggal_mulai).toLocaleDateString('id-ID')} s/d {new Date(item.tanggal_selesai).toLocaleDateString('id-ID')}</div>
        <div style={{ marginTop: '4px', fontStyle: 'italic' }}>"{item.alasan}"</div>
        {item.surat_dokter_url && (
          <a href={item.surat_dokter_url} target="_blank" rel="noreferrer" style={{ fontSize: '11px', color: '#2563eb', display: 'inline-block', marginTop: '6px', textDecoration: 'underline' }}>📄 Lihat Surat Dokter</a>
        )}
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={() => openActionModal(item, 'izin', 'Disetujui')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#3b82f6', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>✓ Verifikasi</button>
        <button onClick={() => openActionModal(item, 'izin', 'Ditolak')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>✕ Tolak</button>
      </div>
    </div>
  );

  // --- RENDER CARD SPL ---
  const renderCardSpl = (item) => (
    <div key={item.id} style={{ background: 'white', padding: '16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: '4px solid #8b5cf6', marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>Surat Perintah Lembur</div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Dibuat oleh: {item.users?.nama}</div>
        </div>
        <span style={{ fontSize: '10px', background: '#f3e8ff', color: '#6b21a8', padding: '4px 8px', borderRadius: '8px', fontWeight: '700', height: 'fit-content' }}>
          Verifikasi HRD
        </span>
      </div>
      <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', marginBottom: '12px', fontSize: '12px', color: '#334155' }}>
        <div>📅 {new Date(item.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <div>⏰ Jam: {item.jam_mulai.substring(0,5)} - {item.jam_selesai.substring(0,5)}</div>
        <div style={{ marginTop: '4px', fontStyle: 'italic' }}>"{item.keterangan}"</div>
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={() => openActionModal(item, 'spl', 'Disetujui')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#3b82f6', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>✓ Verifikasi SPL</button>
        <button onClick={() => openActionModal(item, 'spl', 'Ditolak')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>✕ Tolak</button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Verifikasi HRD</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Persetujuan Tahap 2</p>
        </div>
      </div>

      {/* TAB NAVIGASI */}
      <div style={{ display: 'flex', gap: '10px', padding: '20px 20px 10px 20px' }}>
        <button onClick={() => setActiveTab('izin')} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', backgroundColor: activeTab === 'izin' ? '#1e3a8a' : 'white', color: activeTab === 'izin' ? 'white' : '#64748b', boxShadow: activeTab === 'izin' ? '0 4px 12px rgba(30,58,138,0.3)' : 'none' }}>📄 Izin / Cuti</button>
        <button onClick={() => setActiveTab('spl')} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', backgroundColor: activeTab === 'spl' ? '#1e3a8a' : 'white', color: activeTab === 'spl' ? 'white' : '#64748b', boxShadow: activeTab === 'spl' ? '0 4px 12px rgba(30,58,138,0.3)' : 'none' }}>📝 SPL Lembur</button>
      </div>

      {/* KONTEN LIST */}
      <div style={{ padding: '10px 20px 40px 20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : activeTab === 'izin' ? (
          dataIzin.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada pengajuan Izin/Cuti.</div>
          ) : dataIzin.map(renderCardIzin)
        ) : (
          dataSpl.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada SPL yang butuh verifikasi.</div>
          ) : dataSpl.map(renderCardSpl)
        )}
      </div>

      {/* MODAL CATATAN VERIFIKASI */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 8px 0' }}>
              {actionType === 'Disetujui' ? 'Verifikasi Pengajuan' : 'Tolak Pengajuan'}
            </h2>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
              Berikan catatan verifikasi untuk {selectedItem?.users?.nama}.
            </p>
            
            <form onSubmit={handleProcessAction} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Catatan / Alasan Verifikasi</label>
                <textarea 
                  value={catatan} 
                  onChange={(e) => setCatatan(e.target.value)} 
                  rows="3" 
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', resize: 'none' }} 
                  placeholder={actionType === 'Disetujui' ? "Contoh: Disetujui, sisa cuti mencukupi." : "Contoh: Ditolak karena bersamaan dengan jadwal shift penting."}
                  required 
                />
              </div>
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                <button type="submit" disabled={submitLoading} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: actionType === 'Disetujui' ? '#3b82f6' : '#ef4444', color: 'white', fontWeight: 'bold', cursor: submitLoading ? 'not-allowed' : 'pointer' }}>
                  {submitLoading ? 'Menyimpan...' : 'Konfirmasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}