import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminFixedShift() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [karyawan, setKaryawan] = useState([]);
  const [shifts, setShifts] = useState([]);
  
  // State untuk filter dan bulk action
  const [filterDivisi, setFilterDivisi] = useState('Semua');
  const [bulkShiftId, setBulkShiftId] = useState('');
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: u } = await supabase.from('users').select('id, nama, nip, bagian, default_shift_id').order('nama');
    const { data: s } = await supabase.from('master_shift').select('*').order('jam_masuk');
    if (u) setKaryawan(u);
    if (s) setShifts(s);
    setLoading(false);
  };

  // Daftar Divisi Unik untuk Filter
  const daftarDivisi = useMemo(() => {
    const divisi = karyawan.map(u => u.bagian || 'Umum');
    return ['Semua', ...new Set(divisi)];
  }, [karyawan]);

  // Karyawan yang ditampilkan berdasarkan filter
  const filteredKaryawan = useMemo(() => {
    if (filterDivisi === 'Semua') return karyawan;
    return karyawan.filter(u => (u.bagian || 'Umum') === filterDivisi);
  }, [karyawan, filterDivisi]);

  // Simpan Per Individu
  const handleSaveIndividu = async (userId, shiftId) => {
    // Optimistic UI Update
    setKaryawan(prev => prev.map(u => u.id === userId ? { ...u, default_shift_id: shiftId || null } : u));
    
    const { error } = await supabase.from('users').update({ default_shift_id: shiftId || null }).eq('id', userId);
    if (error) {
      showToast('Gagal menyimpan: ' + error.message, 'error');
      fetchData(); // Rollback jika error
    } else {
      showToast('Shift default diperbarui!', 'success', 1500);
    }
  };

  // Simpan Massal (Berdasarkan Divisi yang difilter)
  const handleBulkUpdate = async () => {
    if (!bulkShiftId) return showToast('Pilih shift terlebih dahulu!', 'warning');
    if (filteredKaryawan.length === 0) return showToast('Tidak ada karyawan di bagian ini.', 'warning');
    
    if (!confirm(`Terapkan shift ini ke ${filteredKaryawan.length} karyawan di bagian ${filterDivisi}?`)) return;

    setIsBulkUpdating(true);
    const ids = filteredKaryawan.map(u => u.id);

    // Update di database
    const { error } = await supabase.from('users')
      .update({ default_shift_id: bulkShiftId })
      .in('id', ids);

    if (error) {
      showToast('Gagal update massal: ' + error.message, 'error');
    } else {
      showToast('Berhasil diterapkan ke semua karyawan di bagian ini!', 'success');
      setBulkShiftId('');
      fetchData(); // Refresh data
    }
    setIsBulkUpdating(false);
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/shift')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Employee Fixed Shift</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Atur shift default karyawan</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        
        {/* FILTER & BULK ACTION */}
        <div style={{ background: 'white', padding: '16px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <label style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b', display: 'block', marginBottom: '8px' }}>Filter Berdasarkan Bagian</label>
          <select 
            value={filterDivisi} 
            onChange={(e) => setFilterDivisi(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', marginBottom: '16px', backgroundColor: '#f8fafc', fontWeight: '600' }}
          >
            {daftarDivisi.map(d => <option key={d} value={d}>{d === 'Semua' ? 'Semua Bagian' : `Bagian ${d}`}</option>)}
          </select>

          {filterDivisi !== 'Semua' && (
            <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#10b981', display: 'block', marginBottom: '8px' }}>Terapkan Massal (Bagian {filterDivisi})</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select 
                  value={bulkShiftId} 
                  onChange={(e) => setBulkShiftId(e.target.value)}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                >
                  <option value="" disabled>Pilih Shift...</option>
                  {shifts.map(s => <option key={s.id} value={s.id}>{s.nama_shift} ({s.jam_masuk.substring(0,5)}-{s.jam_pulang.substring(0,5)})</option>)}
                </select>
                <button 
                  onClick={handleBulkUpdate} 
                  disabled={isBulkUpdating || !bulkShiftId}
                  style={{ background: '#10b981', color: 'white', border: 'none', padding: '0 16px', borderRadius: '8px', fontWeight: 'bold', fontSize: '12px', cursor: isBulkUpdating ? 'not-allowed' : 'pointer', opacity: !bulkShiftId ? 0.5 : 1 }}
                >
                  {isBulkUpdating ? '...' : 'Terapkan'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* LIST KARYAWAN */}
        {loading ? <p style={{ textAlign: 'center', color: '#64748b' }}>Memuat data...</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredKaryawan.length === 0 ? (
               <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>Tidak ada karyawan di bagian ini.</p>
            ) : filteredKaryawan.map((u) => (
              <div key={u.id} style={{ background: 'white', padding: '14px 16px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>{u.nip} · {u.bagian}</div>
                <select 
                  value={u.default_shift_id || ''} 
                  onChange={(e) => handleSaveIndividu(u.id, e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }}
                >
                  <option value="">-- Belum Diatur --</option>
                  {shifts.map(s => <option key={s.id} value={s.id}>{s.nama_shift} ({s.jam_masuk.substring(0,5)} - {s.jam_pulang.substring(0,5)})</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}