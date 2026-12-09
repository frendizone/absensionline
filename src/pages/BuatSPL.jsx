import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function BuatSPL() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [managers, setManagers] = useState([]);
  
  // Form State
  const [tanggal, setTanggal] = useState('');
  const [jamMulai, setJamMulai] = useState('');
  const [jamSelesai, setJamSelesai] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [approverId, setApproverId] = useState('');
  const [selectedKaryawan, setSelectedKaryawan] = useState([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  // State untuk Filter Divisi
  const [filterDivisi, setFilterDivisi] = useState('Semua');

  useEffect(() => {
    const fetchData = async () => {
    const { data: users } = await supabase.from('users').select('id, nama, nip, role, bagian, jabatan').eq('is_active', true).order('nama');
  if (users) {
    setDataKaryawan(users.filter(u => u.role !== 'admin' && u.role !== 'manager' && u.role !== 'hr'));
    setManagers(users.filter(u => u.role === 'manager')); // manager aktif
}
      setLoading(false);
    };
    fetchData();
  }, []);

  // Daftar Divisi Unik untuk Filter
  const daftarDivisi = useMemo(() => {
    const divisi = dataKaryawan.map(u => u.bagian || 'Umum');
    return ['Semua', ...new Set(divisi)];
  }, [dataKaryawan]);

  // Karyawan yang ditampilkan berdasarkan filter
  const filteredKaryawan = useMemo(() => {
    if (filterDivisi === 'Semua') return dataKaryawan;
    return dataKaryawan.filter(u => (u.bagian || 'Umum') === filterDivisi);
  }, [dataKaryawan, filterDivisi]);

  // --- LOGIKA PILIH KARYAWAN ---
  const handleSelectAll = () => {
    const allFilteredIds = filteredKaryawan.map(u => u.id);
    // Jika semua yang difilter sudah terpilih, maka hilangkan centangnya (Uncheck All)
    const isAllSelected = allFilteredIds.every(id => selectedKaryawan.includes(id));
    
    if (isAllSelected) {
      setSelectedKaryawan(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setSelectedKaryawan(prev => [...new Set([...prev, ...allFilteredIds])]);
    }
  };

  const toggleKaryawan = (id) => {
    setSelectedKaryawan(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tanggal || !jamMulai || !jamSelesai || !keterangan || !approverId || selectedKaryawan.length === 0) {
      return showToast('Lengkapi semua data dan pilih minimal 1 karyawan!', 'warning');
    }
    
    setSubmitLoading(true);
    const { data: { session } } = await supabase.auth.getSession();

    // 1. Simpan SPL Induk
    const { data: splData, error: splError } = await supabase.from('spl').insert({
      tanggal, jam_mulai: jamMulai, jam_selesai: jamSelesai, keterangan,
      created_by: session.user.id,
      approver_id: approverId,
      status_manager: 'Pending',
      status_hrd: 'Pending'
    }).select().single();

    if (splError) {
      showToast('Gagal buat SPL: ' + splError.message, 'error');
      setSubmitLoading(false);
      return;
    }

    // 2. Simpan Detail Karyawan
    const karyawanPayload = selectedKaryawan.map(uid => ({
      spl_id: splData.id,
      uid: uid
    }));

    const { error: detailError } = await supabase.from('spl_karyawan').insert(karyawanPayload);

    if (detailError) {
      showToast('Gagal simpan karyawan: ' + detailError.message, 'error');
    } else {
      showToast('SPL berhasil dibuat dan dikirim ke Manager!', 'success');
      setTanggal(''); setJamMulai(''); setJamSelesai(''); setKeterangan(''); setApproverId(''); setSelectedKaryawan([]);
    }
    setSubmitLoading(false);
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Buat SPL</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Surat Perintah Lembur</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <form onSubmit={handleSubmit} style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Tanggal Lembur</label>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Jam Mulai</label>
              <input type="time" value={jamMulai} onChange={(e) => setJamMulai(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Jam Selesai</label>
              <input type="time" value={jamSelesai} onChange={(e) => setJamSelesai(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Pekerjaan / Keterangan</label>
            <textarea value={keterangan} onChange={(e) => setKeterangan(e.target.value)} rows="2" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', resize: 'none' }} placeholder="Contoh: Pengepakan barang urgent" required />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Pilih Manager (Approver)</label>
            <select value={approverId} onChange={(e) => setApproverId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', backgroundColor: '#f8fafc' }} required>
              <option value="" disabled>Pilih Manager...</option>
              {managers.map(m => <option key={m.id} value={m.id}>{m.nama}</option>)}
            </select>
          </div>

          {/* PILIH KARYAWAN DENGAN FILTER DIVISI */}
          <div style={{ border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', background: '#f8fafc', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
                Karyawan Lembur <span style={{ color: '#2563eb' }}>({selectedKaryawan.length})</span>
              </label>
              {/* DROPDOWN FILTER DIVISI */}
              <select 
                value={filterDivisi} 
                onChange={(e) => setFilterDivisi(e.target.value)}
                style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '11px', outline: 'none', fontWeight: '600' }}
              >
                {daftarDivisi.map(d => <option key={d} value={d}>Bagian: {d}</option>)}
              </select>
            </div>
            
            <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#2563eb' }}>
                <input type="checkbox" onChange={handleSelectAll} checked={filteredKaryawan.length > 0 && filteredKaryawan.every(u => selectedKaryawan.includes(u.id))} style={{ width: '16px', height: '16px' }} />
                Pilih Semua (Bagian {filterDivisi})
              </label>
            </div>
            
            <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
              {filteredKaryawan.map(k => (
                <label key={k.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', cursor: 'pointer', fontSize: '12px', borderBottom: '1px dashed #f1f5f9' }}>
                  <input type="checkbox" checked={selectedKaryawan.includes(k.id)} onChange={() => toggleKaryawan(k.id)} style={{ width: '16px', height: '16px' }} />
                  <div>
                    <div style={{ fontWeight: '600', color: '#334155' }}>{k.nama}</div>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>{k.nip} · {k.bagian}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <button type="submit" disabled={submitLoading} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: submitLoading ? 'not-allowed' : 'pointer' }}>
            {submitLoading ? 'Mengirim...' : 'Buat & Kirim SPL'}
          </button>
        </form>
      </div>
    </div>
  );
}