import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminApproval() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [activeTab, setActiveTab] = useState('izin'); // 'izin' atau 'lembur'
  const [loading, setLoading] = useState(true);
  const [dataIzin, setDataIzin] = useState([]);
  const [dataLembur, setDataLembur] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    // Ambil semua data izin & lembur beserta profil user yang mengajukan
    const { data: izin } = await supabase.from('izin_cuti')
      .select('*, users(nama, nip, bagian)')
      .order('created_at', { ascending: false });
      
    const { data: lembur } = await supabase.from('lembur')
      .select('*, users(nama, nip, bagian)')
      .order('created_at', { ascending: false });

    if (izin) setDataIzin(izin);
    if (lembur) setDataLembur(lembur);
    setLoading(false);
  };

  const handleAction = async (table, id, newStatus) => {
    if (!confirm(`Yakin ingin menandai pengajuan ini sebagai "${newStatus}"?`)) return;

    const { error } = await supabase.from(table).update({ status: newStatus }).eq('id', id);

    if (error) {
      showToast('Gagal memperbarui status: ' + error.message, 'error');
    } else {
      showToast(`Pengajuan berhasil di-${newStatus.toLowerCase()}!`, 'success');
      fetchData(); // Refresh data
    }
  };

  const renderCard = (item, type) => {
    const isPending = item.status === 'Pending';
    const isApproved = item.status === 'Disetujui';
    const isRejected = item.status === 'Ditolak';
    
    // Warna badge status
    const badgeBg = isPending ? '#fef3c7' : isApproved ? '#d1fae5' : '#fee2e2';
    const badgeColor = isPending ? '#92400e' : isApproved ? '#065f46' : '#991b1b';

    return (
      <div key={item.id} style={{
        background: 'white', padding: '16px', borderRadius: '14px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: `4px solid ${isPending ? '#f59e0b' : isApproved ? '#10b981' : '#ef4444'}`
      }}>
        {/* Header Card: Nama & Status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b' }}>{item.users?.nama || 'Karyawan'}</div>
            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
              {item.users?.nip} · {item.users?.bagian || 'Umum'}
            </div>
          </div>
          <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', background: badgeBg, color: badgeColor }}>
            {item.status}
          </span>
        </div>

        {/* Detail Pengajuan */}
        <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', marginBottom: '12px', fontSize: '12px', color: '#334155' }}>
          {type === 'izin' ? (
            <>
              <div style={{ fontWeight: '700', color: '#2563eb', marginBottom: '4px' }}>Pengajuan {item.jenis}</div>
              <div>📅 {new Date(item.tanggal_mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} s/d {new Date(item.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              <div style={{ marginTop: '6px', fontStyle: 'italic' }}>"{item.alasan}"</div>
            </>
          ) : (
            <>
              <div style={{ fontWeight: '700', color: '#2563eb', marginBottom: '4px' }}>Pengajuan Lembur</div>
              <div>📅 {new Date(item.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
              <div>⏰ {item.jam_mulai} - {item.jam_selesai} WIB</div>
              <div style={{ marginTop: '6px', fontStyle: 'italic' }}>"{item.alasan}"</div>
            </>
          )}
        </div>

        {/* Tombol Aksi (Hanya muncul jika status Pending) */}
        {isPending && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => handleAction(type === 'izin' ? 'izin_cuti' : 'lembur', item.id, 'Disetujui')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#10b981', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>
              ✓ Setujui
            </button>
            <button onClick={() => handleAction(type === 'izin' ? 'izin_cuti' : 'lembur', item.id, 'Ditolak')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>
              ✕ Tolak
            </button>
          </div>
        )}
      </div>
    );
  };

  const currentData = activeTab === 'izin' ? dataIzin : dataLembur;
  const pendingCount = currentData.filter(d => d.status === 'Pending').length;

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f4f7fb',
      fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px'
    }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)',
        padding: '24px 20px', color: 'white',
        borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px',
        display: 'flex', alignItems: 'center', gap: '12px'
      }}>
        <button onClick={() => navigate('/dashboard')} style={{
          background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white',
          width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer',
          display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '16px'
        }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Approval</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Persetujuan Izin & Lembur</p>
        </div>
      </div>

      {/* TAB NAVIGASI */}
      <div style={{ display: 'flex', gap: '10px', padding: '20px 20px 10px 20px' }}>
        <button onClick={() => setActiveTab('izin')} style={{
          flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
          fontWeight: 'bold', cursor: 'pointer', fontSize: '13px',
          backgroundColor: activeTab === 'izin' ? '#1e4a9e' : 'white',
          color: activeTab === 'izin' ? 'white' : '#64748b',
          boxShadow: activeTab === 'izin' ? '0 4px 12px rgba(30,74,158,0.3)' : 'none'
        }}>✈️ Izin / Cuti</button>
        <button onClick={() => setActiveTab('lembur')} style={{
          flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
          fontWeight: 'bold', cursor: 'pointer', fontSize: '13px',
          backgroundColor: activeTab === 'lembur' ? '#1e4a9e' : 'white',
          color: activeTab === 'lembur' ? 'white' : '#64748b',
          boxShadow: activeTab === 'lembur' ? '0 4px 12px rgba(30,74,158,0.3)' : 'none'
        }}>🕒 Lembur</button>
      </div>

      {/* INFO PENDING */}
      {pendingCount > 0 && (
        <div style={{ padding: '0 20px 10px 20px' }}>
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '10px 14px', borderRadius: '10px', fontSize: '12px', color: '#92400e', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
            ⚠️ Terdapat {pendingCount} pengajuan yang menunggu persetujuan Anda.
          </div>
        </div>
      )}

      {/* KONTEN LIST */}
      <div style={{ padding: '10px 20px 40px 20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
            <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
            Memuat data...
          </div>
        ) : currentData.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>
            Belum ada pengajuan {activeTab === 'izin' ? 'Izin/Cuti' : 'Lembur'}.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {currentData.map((item) => renderCard(item, activeTab))}
          </div>
        )}
      </div>
    </div>
  );
}