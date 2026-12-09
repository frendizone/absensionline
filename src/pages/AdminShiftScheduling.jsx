import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminShiftScheduling() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [masterShift, setMasterShift] = useState([]);

  const [formAssign, setFormAssign] = useState({
    tanggal: new Date().toISOString().split('T')[0], 
    shift_id: '', 
    keterangan: 'Masuk'
  });
  
  const [selectedKaryawanIds, setSelectedKaryawanIds] = useState([]);
  const [filterDivisi, setFilterDivisi] = useState('Semua');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: users } = await supabase.from('users').select('id, nama, nip, bagian, jabatan').eq('is_active', true).order('nama');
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
    if (selectedKaryawanIds.length === 0) return showToast('Pilih minimal satu karyawan!', 'warning');
    if (formAssign.keterangan === 'Masuk' && !formAssign.shift_id) return showToast('Pilih shift kerja!', 'warning');
    
    setLoading(true);

    // LOGIKA CROSS-MIDNIGHT
    let tglSelesai = formAssign.tanggal;
    if (formAssign.keterangan === 'Masuk' && formAssign.shift_id) {
      const selectedShift = masterShift.find(s => s.id === formAssign.shift_id);
      // Jika jam pulang lebih kecil dari jam masuk (misal masuk 22:00, pulang 06:00), berarti lewat tengah malam
      if (selectedShift && selectedShift.jam_pulang < selectedShift.jam_masuk) {
        const nextDay = new Date(formAssign.tanggal);
        nextDay.setDate(nextDay.getDate() + 1);
        tglSelesai = nextDay.toISOString().split('T')[0];
      }
    }

    // Ambil ID user yang sedang login (Admin) untuk audit log
    const { data: { session } } = await supabase.auth.getSession();

    const payload = selectedKaryawanIds.map(uid => ({
      uid: uid, 
      tanggal: formAssign.tanggal,
      tanggal_selesai: formAssign.keterangan === 'Libur' ? formAssign.tanggal : tglSelesai,
      shift_id: formAssign.keterangan === 'Libur' ? null : formAssign.shift_id,
      keterangan: formAssign.keterangan,
      is_override: true,
      diubah_oleh: session?.user?.id
    }));

    const { error } = await supabase.from('jadwal').upsert(payload, { onConflict: 'uid, tanggal' });
    setLoading(false);
    if (error) showToast('Gagal menyimpan: ' + error.message, 'error');
    else { showToast(`Jadwal tersimpan untuk ${selectedKaryawanIds.length} karyawan!`, 'success'); setSelectedKaryawanIds([]); }
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/shift')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Shift Scheduling</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Penugasan tanggal spesifik</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Tanggal Mulai Shift</label>
              <input type="date" value={formAssign.tanggal} onChange={(e) => setFormAssign({...formAssign, tanggal: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Status</label>
                <select value={formAssign.keterangan} onChange={(e) => setFormAssign({...formAssign, keterangan: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}>
                  <option value="Masuk">Masuk</option>
                  <option value="Libur">Libur</option>
                </select>
              </div>
              {formAssign.keterangan === 'Masuk' && (
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Shift</label>
                  <select value={formAssign.shift_id} onChange={(e) => setFormAssign({...formAssign, shift_id: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required>
                    <option value="" disabled>Pilih...</option>
                    {masterShift.map(s => <option key={s.id} value={s.id}>{s.nama_shift} ({s.jam_masuk.substring(0,5)} - {s.jam_pulang.substring(0,5)})</option>)}
                  </select>
                </div>
              )}
            </div>

            <div style={{ border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
                  Pilih Karyawan <span style={{ color: '#2563eb' }}>({selectedKaryawanIds.length})</span>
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

              <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {filteredKaryawan.map(u => (
                  <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', cursor: 'pointer', fontSize: '12px', borderBottom: '1px dashed #f1f5f9' }}>
                    <input type="checkbox" checked={selectedKaryawanIds.includes(u.id)} onChange={() => handleToggleKaryawan(u.id)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                    <div>
                      <div style={{ fontWeight: '600', color: '#334155' }}>{u.nama}</div>
                      <div style={{ fontSize: '10px', color: '#94a3b8' }}>{u.nip} · {u.bagian}{u.jabatan && ` · ${u.jabatan}`}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" disabled={loading} style={{ background: '#2563eb', color: 'white', padding: '14px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '10px' }}>
              {loading ? 'Menyimpan...' : `Simpan Jadwal ke ${selectedKaryawanIds.length} Karyawan`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}