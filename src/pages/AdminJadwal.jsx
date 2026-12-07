import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminJadwal() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [activeTab, setActiveTab] = useState('penugasan'); 
  
  const [dataKaryawan, setDataKaryawan] = useState([]);
  const [masterShift, setMasterShift] = useState([]);
  const [loading, setLoading] = useState(true);

  // State untuk Form Penugasan
  const [formAssign, setFormAssign] = useState({
    tanggal: new Date().toISOString().split('T')[0], 
    shift_id: '', 
    keterangan: 'Masuk'
  });
  
  // State untuk Pemilihan Karyawan (Fleksibel)
  const [selectedKaryawanIds, setSelectedKaryawanIds] = useState([]);
  const [filterDivisi, setFilterDivisi] = useState('Semua');

  // State Master Shift
  const [formShift, setFormShift] = useState({ id: null, nama_shift: '', jam_masuk: '', jam_pulang: '' });
  const [isEditShift, setIsEditShift] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: users } = await supabase.from('users').select('id, nama, nip, bagian').order('nama');
    const { data: shifts } = await supabase.from('master_shift').select('*').order('jam_masuk');
    
    if (users) setDataKaryawan(users);
    if (shifts) setMasterShift(shifts);
    setLoading(false);
  };

  // Daftar Divisi Unik untuk Filter
  const daftarDivisi = useMemo(() => {
    const divisi = dataKaryawan.map(u => u.bagian || 'Umum');
    return ['Semua', ...new Set(divisi)];
  }, [dataKaryawan]);

  // Karyawan yang ditampilkan berdasarkan filter divisi
  const filteredKaryawan = useMemo(() => {
    if (filterDivisi === 'Semua') return dataKaryawan;
    return dataKaryawan.filter(u => (u.bagian || 'Umum') === filterDivisi);
  }, [dataKaryawan, filterDivisi]);

  // --- LOGIKA PEMILIHAN KARYAWAN ---
  const handleSelectAll = () => {
    const allFilteredIds = filteredKaryawan.map(u => u.id);
    // Jika semua yang difilter sudah terpilih, maka hilangkan centangnya (Uncheck All)
    const isAllSelected = allFilteredIds.every(id => selectedKaryawanIds.includes(id));
    
    if (isAllSelected) {
      setSelectedKaryawanIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      // Jika belum, tambahkan semua yang difilter ke dalam list terpilih
      setSelectedKaryawanIds(prev => [...new Set([...prev, ...allFilteredIds])]);
    }
  };

  const handleToggleKaryawan = (id) => {
    setSelectedKaryawanIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // --- AUTO DETECT SABTU / MINGGU ---
  const handleTanggalChange = (tgl) => {
    const day = new Date(tgl).getDay(); 
    let newKeterangan = 'Masuk';
    let newShiftId = formAssign.shift_id;

    if (day === 0) {
      newKeterangan = 'Libur';
      newShiftId = '';
    } else if (day === 6) {
      newKeterangan = 'Masuk';
      const shiftSabtu = masterShift.find(s => s.nama_shift.toLowerCase().includes('sabtu'));
      if (shiftSabtu) newShiftId = shiftSabtu.id;
    }

    setFormAssign(prev => ({ ...prev, tanggal: tgl, keterangan: newKeterangan, shift_id: newShiftId }));
  };

  // --- SIMPAN JADWAL MASSAL ---
  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (selectedKaryawanIds.length === 0) return showToast('Pilih minimal satu karyawan!', 'warning');
    if (formAssign.keterangan === 'Masuk' && !formAssign.shift_id) return showToast('Pilih shift kerja!', 'warning');
    
    setLoading(true);

    // Siapkan data untuk dimasukkan secara massal (Bulk Insert/Upsert)
    const payload = selectedKaryawanIds.map(uid => ({
      uid: uid,
      tanggal: formAssign.tanggal,
      shift_id: formAssign.keterangan === 'Libur' ? null : formAssign.shift_id,
      keterangan: formAssign.keterangan
    }));

    const { error } = await supabase.from('jadwal').upsert(payload, { onConflict: 'uid, tanggal' });

    setLoading(false);
    if (error) {
      showToast('Gagal menyimpan jadwal: ' + error.message, 'error');
    } else {
      showToast(`Jadwal berhasil disimpan untuk ${selectedKaryawanIds.length} karyawan!`, 'success');
      setSelectedKaryawanIds([]); // Reset pilihan
    }
  };

  // ... (Fungsi Master Shift sama seperti sebelumnya: handleShiftSubmit, handleEditShiftClick, handleDeleteShift, resetShiftForm)

  const handleShiftSubmit = async (e) => {
    e.preventDefault();
    if (!formShift.nama_shift || !formShift.jam_masuk || !formShift.jam_pulang) return showToast('Lengkapi data shift!', 'warning');

    if (isEditShift) {
      const { error } = await supabase.from('master_shift').update({
        nama_shift: formShift.nama_shift, jam_masuk: formShift.jam_masuk, jam_pulang: formShift.jam_pulang
      }).eq('id', formShift.id);
      if (error) showToast('Gagal update: ' + error.message, 'error');
      else { showToast('Shift diperbarui!', 'success'); resetShiftForm(); fetchData(); }
    } else {
      const { error } = await supabase.from('master_shift').insert({
        nama_shift: formShift.nama_shift, jam_masuk: formShift.jam_masuk, jam_pulang: formShift.jam_pulang
      });
      if (error) showToast('Gagal menambah: ' + error.message, 'error');
      else { showToast('Shift ditambahkan!', 'success'); resetShiftForm(); fetchData(); }
    }
  };

  const handleEditShiftClick = (shift) => {
    setFormShift({ id: shift.id, nama_shift: shift.nama_shift, jam_masuk: shift.jam_masuk, jam_pulang: shift.jam_pulang });
    setIsEditShift(true);
  };

  const handleDeleteShift = async (id, nama) => {
    if (!confirm(`Hapus shift "${nama}"?`)) return;
    const { error } = await supabase.from('master_shift').delete().eq('id', id);
    if (error) showToast('Gagal menghapus: ' + error.message, 'error');
    else { showToast('Shift dihapus!', 'success'); fetchData(); }
  };

  const resetShiftForm = () => {
    setFormShift({ id: null, nama_shift: '', jam_masuk: '', jam_pulang: '' });
    setIsEditShift(false);
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Pengaturan Jadwal</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola shift & penugasan</p>
        </div>
      </div>

      {/* TAB NAVIGASI */}
      <div style={{ display: 'flex', gap: '10px', padding: '20px 20px 10px 20px' }}>
        <button onClick={() => setActiveTab('penugasan')} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', backgroundColor: activeTab === 'penugasan' ? '#1e4a9e' : 'white', color: activeTab === 'penugasan' ? 'white' : '#64748b', boxShadow: activeTab === 'penugasan' ? '0 4px 12px rgba(30,74,158,0.3)' : 'none' }}>📅 Penugasan</button>
        <button onClick={() => setActiveTab('master')} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px', backgroundColor: activeTab === 'master' ? '#1e4a9e' : 'white', color: activeTab === 'master' ? 'white' : '#64748b', boxShadow: activeTab === 'master' ? '0 4px 12px rgba(30,74,158,0.3)' : 'none' }}>⚙️ Master Shift</button>
      </div>

      <div style={{ padding: '10px 20px 40px 20px' }}>
        {loading && !dataKaryawan.length ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Memuat data...</div>
        ) : activeTab === 'penugasan' ? (
          /* --- TAB PENUGASAN JADWAL --- */
          <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '16px', color: '#1e293b' }}>Buat Jadwal Karyawan</h3>

            <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              {/* 1. TANGGAL */}
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Tanggal</label>
                <input type="date" value={formAssign.tanggal} onChange={(e) => handleTanggalChange(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
              </div>

              {/* 2. STATUS KEHADIRAN & SHIFT */}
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

              {/* 3. SELEKSI KARYAWAN (FLEKSIBEL) */}
              <div style={{ border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
                    Pilih Karyawan <span style={{ color: '#2563eb' }}>({selectedKaryawanIds.length} terpilih)</span>
                  </label>
                  {/* Filter Divisi */}
                  <select 
                    value={filterDivisi} 
                    onChange={(e) => setFilterDivisi(e.target.value)}
                    style={{ padding: '6px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '11px', outline: 'none' }}
                  >
                    {daftarDivisi.map(d => <option key={d} value={d}>Bagian: {d}</option>)}
                  </select>
                </div>

                {/* Tombol Pilih Semua */}
                <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#2563eb' }}>
                    <input 
                      type="checkbox" 
                      onChange={handleSelectAll} 
                      checked={filteredKaryawan.length > 0 && filteredKaryawan.every(u => selectedKaryawanIds.includes(u.id))}
                      style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                    Pilih Semua (Bagian {filterDivisi})
                  </label>
                </div>

                {/* List Karyawan dengan Scroll */}
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {filteredKaryawan.map(u => (
                    <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', cursor: 'pointer', fontSize: '12px', borderBottom: '1px dashed #f1f5f9' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedKaryawanIds.includes(u.id)}
                        onChange={() => handleToggleKaryawan(u.id)}
                        style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                      <div>
                        <div style={{ fontWeight: '600', color: '#334155' }}>{u.nama}</div>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>{u.nip} · {u.bagian}</div>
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
        ) : (
          /* --- TAB MASTER SHIFT (Kode Sebelumnya) --- */
          <div>
            <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                  {isEditShift ? 'Edit Shift' : 'Tambah Shift Baru'}
                </h3>
                {isEditShift && (
                  <button onClick={resetShiftForm} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                )}
              </div>
              <form onSubmit={handleShiftSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Nama Shift</label>
                  <input type="text" placeholder="Contoh: Sabtu Setengah Hari" value={formShift.nama_shift} onChange={(e) => setFormShift({...formShift, nama_shift: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Jam Masuk</label>
                    <input type="time" value={formShift.jam_masuk} onChange={(e) => setFormShift({...formShift, jam_masuk: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Jam Pulang</label>
                    <input type="time" value={formShift.jam_pulang} onChange={(e) => setFormShift({...formShift, jam_pulang: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
                  </div>
                </div>
                <button type="submit" style={{ background: isEditShift ? '#f59e0b' : '#10b981', color: 'white', padding: '10px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: 'pointer', marginTop: '6px' }}>
                  {isEditShift ? 'Update Shift' : '+ Tambah Shift'}
                </button>
              </form>
            </div>

            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Daftar Shift</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {masterShift.map((s) => (
                <div key={s.id} style={{ background: 'white', padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #3b82f6' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{s.nama_shift}</div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{s.jam_masuk} - {s.jam_pulang}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => handleEditShiftClick(s)} style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}>✏️</button>
                    <button onClick={() => handleDeleteShift(s.id, s.nama_shift)} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}>🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}