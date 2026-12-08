import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminFixedShift() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [masterShift, setMasterShift] = useState([]);

  // State Form Penugasan
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [selectedKaryawanIds, setSelectedKaryawanIds] = useState([]);
  const [filterDivisi, setFilterDivisi] = useState('Semua');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: users } = await supabase.from('users').select('id, nama, nip, bagian, default_shift_id').order('nama');
    const { data: shifts } = await supabase.from('master_shift').select('*').order('jam_masuk');
    if (users) setDataKaryawan(users);
    if (shifts) setMasterShift(shifts);
    setLoading(false);
  };

  const daftarDivisi = useMemo(() => {
    const divisi = dataKaryawan.map(u => u.bagian || 'Umum');
    return ['Semua', ...new Set(divisi)];
  }, [dataKaryawan]);

  const filteredKaryawan = useMemo(() => {
    if (filterDivisi === 'Semua') return dataKaryawan;
    return dataKaryawan.filter(u => (u.bagian || 'Umum') === filterDivisi);
  }, [dataKaryawan, filterDivisi]);

  const handleSelectAll = () => {
    const allFilteredIds = filteredKaryawan.map(u => u.id);
    const isAllSelected = allFilteredIds.every(id => selectedKaryawanIds.includes(id));
    if (isAllSelected) setSelectedKaryawanIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    else setSelectedKaryawanIds(prev => [...new Set([...prev, ...allFilteredIds])]);
  };

  const handleToggleKaryawan = (id) => {
    setSelectedKaryawanIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedShiftId) return showToast('Pilih shift default terlebih dahulu!', 'warning');
    if (selectedKaryawanIds.length === 0) return showToast('Pilih minimal satu karyawan!', 'warning');
    
    if (!confirm(`Terapkan shift ini ke ${selectedKaryawanIds.length} karyawan terpilih?`)) return;

    setIsSaving(true);

    // Update di database secara massal (Bulk Update)
    const { error } = await supabase.from('users')
      .update({ default_shift_id: selectedShiftId === 'HAPUS' ? null : selectedShiftId })
      .in('id', selectedKaryawanIds);

    setIsSaving(false);
    if (error) {
      showToast('Gagal menyimpan: ' + error.message, 'error');
    } else {
      showToast(`Shift default berhasil diterapkan ke ${selectedKaryawanIds.length} karyawan!`, 'success');
      setSelectedKaryawanIds([]);
      setSelectedShiftId('');
      fetchData(); // Refresh data
    }
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/shift')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Employee Fixed Shift</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Atur shift default massal</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* 1. PILIH SHIFT DEFAULT */}
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Pilih Shift Default</label>
              <select 
                value={selectedShiftId} 
                onChange={(e) => setSelectedShiftId(e.target.value)} 
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', fontWeight: '600' }}
                required
              >
                <option value="" disabled>-- Pilih Shift --</option>
                <option value="HAPUS" style={{ color: '#ef4444' }}>-- Hapus Shift (Kosongkan) --</option>
                {masterShift.map(s => <option key={s.id} value={s.id}>{s.nama_shift} ({s.jam_masuk.substring(0,5)} - {s.jam_pulang.substring(0,5)})</option>)}
              </select>
            </div>

            {/* 2. SELEKSI KARYAWAN */}
            <div style={{ border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
                  Pilih Karyawan <span style={{ color: '#2563eb' }}>({selectedKaryawanIds.length} terpilih)</span>
                </label>
                <select value={filterDivisi} onChange={(e) => setFilterDivisi(e.target.value)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '11px', outline: 'none' }}>
                  {daftarDivisi.map(d => <option key={d} value={d}>Bagian: {d}</option>)}
                </select>
              </div>

              <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#2563eb' }}>
                  <input type="checkbox" onChange={handleSelectAll} checked={filteredKaryawan.length > 0 && filteredKaryawan.every(u => selectedKaryawanIds.includes(u.id))} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                  Pilih Semua (Bagian {filterDivisi})
                </label>
              </div>

              <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {filteredKaryawan.map(u => (
                  <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', cursor: 'pointer', fontSize: '12px', borderBottom: '1px dashed #f1f5f9' }}>
                    <input type="checkbox" checked={selectedKaryawanIds.includes(u.id)} onChange={() => handleToggleKaryawan(u.id)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '600', color: '#334155' }}>{u.nama}</div>
                      <div style={{ fontSize: '10px', color: '#94a3b8' }}>{u.nip} · {u.bagian}</div>
                    </div>
                    {/* Tampilkan indikator jika sudah punya shift default */}
                    {u.default_shift_id && (
                      <div style={{ fontSize: '10px', background: '#d1fae5', color: '#065f46', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>Sudah ada</div>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" disabled={isSaving || selectedKaryawanIds.length === 0} style={{ background: '#2563eb', color: 'white', padding: '14px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: isSaving || selectedKaryawanIds.length === 0 ? 'not-allowed' : 'pointer', marginTop: '10px', opacity: selectedKaryawanIds.length === 0 ? 0.6 : 1 }}>
              {isSaving ? 'Menyimpan...' : `Terapkan Shift ke ${selectedKaryawanIds.length} Karyawan`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}