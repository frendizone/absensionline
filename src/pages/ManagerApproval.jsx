import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function ManagerApproval() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [activeTab, setActiveTab] = useState('izin');
  const [loading, setLoading] = useState(true);
  const [dataIzin, setDataIzin] = useState([]);
  const [dataLembur, setDataLembur] = useState([]);

  useEffect(() => { 
    fetchData(); 
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return navigate('/');

    // Ambil data yang di-assign ke manager ini dan masih Pending
    const { data: izin } = await supabase.from('izin_cuti')
      .select('*, users!izin_cuti_uid_fkey(nama, nip, bagian)')
      .eq('approver_id', session.user.id)
      .eq('status_manager', 'Pending')
      .order('created_at', { ascending: false });
      
    const { data: lembur } = await supabase.from('lembur')
      .select('*, users!lembur_uid_fkey(nama, nip, bagian)')
      .eq('approver_id', session.user.id)
      .eq('status_manager', 'Pending')
      .order('created_at', { ascending: false });

    const { data: spl } = await supabase.from('spl')
    .select('*, users!spl_created_by_fkey(nama)') // Ambil nama pembuat SPL
    .eq('approver_id', session.user.id)
    .eq('status_manager', 'Pending');
      

    if (izin) setDataIzin(izin);
    if (lembur) setDataLembur(lembur);
    setLoading(false);
  };

  const handleAction = async (table, id, action) => {
    if (!confirm(`Yakin ingin ${action === 'Disetujui' ? 'menyetujui' : 'menolak'} pengajuan ini?`)) return;
    
    const { data: { session } } = await supabase.auth.getSession();
    
    const updateData = { status_manager: action };
    if (action === 'Disetujui') {
      updateData.approved_by_manager = session.user.id;
    }

    const { error } = await supabase.from(table).update(updateData).eq('id', id);
    
    if (error) {
      showToast('Gagal: ' + error.message, 'error');
    } else {
      showToast(`Pengajuan di-${action.toLowerCase()}!`, 'success');
      // Hapus dari tampilan lokal agar langsung hilang
      if (table === 'izin_cuti') setDataIzin(prev => prev.filter(item => item.id !== id));
      if (table === 'lembur') setDataLembur(prev => prev.filter(item => item.id !== id));
    }

    const { error } = await supabase.from('spl').update({ 
    status_manager: action,
    // approved_by_manager: session.user.id // (Opsional jika kolomnya ada)
  }).eq('id', id);
  
  };

  const renderCard = (item, type) => (
    <div key={item.id} style={{ background: 'white', padding: '16px', borderRadius: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: '4px solid #f59e0b', marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>{item.users?.nama}</div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>{item.users?.nip} · {item.users?.bagian}</div>
        </div>
        <span style={{ fontSize: '10px', background: '#fef3c7', color: '#92400e', padding: '4px 8px', borderRadius: '8px', fontWeight: '700', height: 'fit-content' }}>
          Menunggu Manager
        </span>
      </div>
      <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', marginBottom: '12px', fontSize: '12px', color: '#334155' }}>
        {type === 'izin' ? (
          <>
            <div style={{ fontWeight: '700', color: '#2563eb', marginBottom: '4px' }}>{item.jenis}</div>
            <div>📅 {new Date(item.tanggal_mulai).toLocaleDateString('id-ID')} s/d {new Date(item.tanggal_selesai).toLocaleDateString('id-ID')}</div>
            <div style={{ marginTop: '4px', fontStyle: 'italic' }}>"{item.alasan}"</div>
          </>
        ) : (
          <>
            <div style={{ fontWeight: '700', color: '#2563eb', marginBottom: '4px' }}>Lembur</div>
            <div>📅 {new Date(item.tanggal).toLocaleDateString('id-ID')} ({item.durasi_jam} Jam)</div>
            <div style={{ marginTop: '4px', fontStyle: 'italic' }}>"{item.keterangan}"</div>
          </>
        )}
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={() => handleAction(type === 'izin' ? 'izin_cuti' : 'lembur', item.id, 'Disetujui')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#10b981', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>✓ Setujui</button>
        <button onClick={() => handleAction(type === 'izin' ? 'izin_cuti' : 'lembur', item.id, 'Ditolak')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>✕ Tolak</button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #065f46 0%, #10b981 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Approval Manager</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Persetujuan Tahap 1</p>
        </div>
      </div>

      {/* TAB NAVIGASI */}
      <div style={{ display: 'flex', gap: '10px', padding: '20px 20px 10px 20px' }}>
        <button onClick={() => setActiveTab('izin')} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', backgroundColor: activeTab === 'izin' ? '#065f46' : 'white', color: activeTab === 'izin' ? 'white' : '#64748b', boxShadow: activeTab === 'izin' ? '0 4px 12px rgba(6,95,70,0.3)' : 'none' }}>📄 Izin / Cuti</button>
        <button onClick={() => setActiveTab('lembur')} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', backgroundColor: activeTab === 'lembur' ? '#065f46' : 'white', color: activeTab === 'lembur' ? 'white' : '#64748b', boxShadow: activeTab === 'lembur' ? '0 4px 12px rgba(6,95,70,0.3)' : 'none' }}>🕒 Lembur</button>
      </div>

      {/* KONTEN LIST */}
      <div style={{ padding: '10px 20px 40px 20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : (activeTab === 'izin' ? dataIzin : dataLembur).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada pengajuan yang menunggu persetujuan Manager.</div>
        ) : (
          (activeTab === 'izin' ? dataIzin : dataLembur).map(item => renderCard(item, activeTab))
        )}
      </div>
    </div>
  );
}