import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminDivisi() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [divisiList, setDivisiList] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  // State Modal Form
  const [showFormModal, setShowFormModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({ id: null, nama: '', deskripsi: '', kepala_divisi_id: '' });

  // State Modal Assign
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDivisi, setSelectedDivisi] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    // Ambil data langsung dari tabel (bypass view untuk menghindari RLS)
    const { data: divisiRaw } = await supabase.from('divisi').select('*').order('nama');
    const { data: users } = await supabase.from('users').select('id, nama, nip, bagian, departemen, role, is_active').order('nama');

    if (divisiRaw && users) {
      const processed = divisiRaw.map(d => {
        const anggota = users.filter(u => (u.bagian === d.nama || u.departemen === d.nama) && u.is_active !== false);
        const kepala = users.find(u => u.id === d.kepala_divisi_id);
        return { ...d, jumlah_karyawan: anggota.length, nama_kepala_divisi: kepala ? kepala.nama : '-' };
      });
      setDivisiList(processed);
    }
    if (users) setAllUsers(users);
    setLoading(false);
  };

  // --- CRUD DIVISI ---
  const handleOpenForm = (divisi = null) => {
    if (divisi) {
      setFormData({ id: divisi.id, nama: divisi.nama, deskripsi: divisi.deskripsi || '', kepala_divisi_id: divisi.kepala_divisi_id || '' });
      setIsEdit(true);
    } else {
      setFormData({ id: null, nama: '', deskripsi: '', kepala_divisi_id: '' });
      setIsEdit(false);
    }
    setShowFormModal(true);
  };

  const handleSubmitDivisi = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim()) return showToast('Nama divisi wajib diisi!', 'warning');

    const payload = {
      nama: formData.nama.trim(),
      deskripsi: formData.deskripsi.trim() || null,
      kepala_divisi_id: formData.kepala_divisi_id || null
    };

    const { error } = isEdit 
      ? await supabase.from('divisi').update(payload).eq('id', formData.id)
      : await supabase.from('divisi').insert(payload);

    if (error) {
      showToast(error.code === '23505' ? 'Nama divisi sudah ada!' : 'Gagal: ' + error.message, 'error');
    } else {
      showToast(`Divisi berhasil ${isEdit ? 'diperbarui' : 'ditambahkan'}`, 'success');
      setShowFormModal(false);
      fetchData();
    }
  };

  const handleDeleteDivisi = async (divisi) => {
    if (divisi.jumlah_karyawan > 0) return showToast(`Tidak bisa hapus! Masih ada ${divisi.jumlah_karyawan} karyawan.`, 'warning');
    if (!confirm(`Hapus divisi "${divisi.nama}"?`)) return;

    const { error } = await supabase.from('divisi').delete().eq('id', divisi.id);
    if (error) showToast('Gagal menghapus', 'error');
    else { showToast('Divisi dihapus', 'success'); fetchData(); }
  };

  // --- ASSIGN KARYAWAN ---
  const handleOpenAssign = (divisi) => {
    setSelectedDivisi(divisi);
    const alreadyIn = allUsers.filter(u => (u.bagian === divisi.nama || u.departemen === divisi.nama) && u.is_active !== false).map(u => u.id);
    setSelectedUserIds(alreadyIn);
    setShowAssignModal(true);
  };

  const handleSaveAssign = async () => {
    setAssignLoading(true);
    const previouslyIn = allUsers.filter(u => (u.bagian === selectedDivisi.nama || u.departemen === selectedDivisi.nama) && u.is_active !== false).map(u => u.id);
    const toRemove = previouslyIn.filter(id => !selectedUserIds.includes(id));
    
    if (toRemove.length > 0) await supabase.from('users').update({ bagian: null, departemen: null }).in('id', toRemove);
    if (selectedUserIds.length > 0) await supabase.from('users').update({ bagian: selectedDivisi.nama, departemen: selectedDivisi.nama }).in('id', selectedUserIds);

    setAssignLoading(false);
    showToast('Anggota diperbarui', 'success');
    setShowAssignModal(false);
    fetchData();
  };

  const activeUsers = allUsers.filter(u => u.is_active !== false);

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', width: '100%', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER SIMPLE */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Divisi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola departemen</p>
        </div>
        <button onClick={() => handleOpenForm()} style={{ background: '#10b981', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>+</button>
      </div>

      <div style={{ padding: '20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : divisiList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>Belum ada divisi.</div>
        ) : (
          
          /* PEMBUNGKUS GRID (Hanya satu untuk semua kartu) */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {divisiList.map((d) => (
              /* KARTU DIVISI */
              <div key={d.id} style={{ 
                background: 'white', 
                padding: '20px', 
                borderRadius: '16px', 
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                display: 'flex', 
                flexDirection: 'column', 
                justifyContent: 'space-between',
                height: '100%',
                border: '1px solid #f1f5f9'
              }}>
                
                {/* Bagian Atas: Info Divisi */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#1e293b' }}>{d.nama}</h3>
                      <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '14px' }}>👤</span> {d.nama_kepala_divisi || '-'}
                      </p>
                    </div>
                    <div style={{ background: '#eff6ff', color: '#2563eb', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                      {d.jumlah_karyawan} Anggota
                    </div>
                  </div>
                  
                  {d.deskripsi && (
                    <p style={{ margin: '0 0 16px 0', fontSize: '11px', color: '#94a3b8', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {d.deskripsi}
                    </p>
                  )}
                </div>

                {/* Bagian Bawah: Tombol Aksi */}
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  <button onClick={() => handleOpenAssign(d)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#f1f5f9', color: '#475569', fontSize: '12px', fontWeight: '700', cursor: 'pointer', transition: '0.2s' }}>
                    👥 Anggota
                  </button>
                  <button onClick={() => handleOpenForm(d)} title="Edit" style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', background: '#eff6ff', color: '#2563eb', cursor: 'pointer', transition: '0.2s' }}>
                    ✏️
                  </button>
                  <button onClick={() => handleDeleteDivisi(d)} title="Hapus" style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', background: '#fef2f2', color: '#ef4444', cursor: 'pointer', transition: '0.2s' }}>
                    🗑️
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL FORM (SIMPLE) */}
      {showFormModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '340px', borderRadius: '16px', padding: '20px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '800', margin: '0 0 16px 0' }}>{isEdit ? 'Edit Divisi' : 'Divisi Baru'}</h2>
            <form onSubmit={handleSubmitDivisi} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input type="text" placeholder="Nama Divisi *" value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px' }} required />
              
              <select value={formData.kepala_divisi_id} onChange={e => setFormData({...formData, kepala_divisi_id: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px', color: formData.kepala_divisi_id ? '#1e293b' : '#94a3b8' }}>
                <option value="">- Pilih Kepala Divisi (Opsional) -</option>
                {activeUsers.map(u => <option key={u.id} value={u.id}>{u.nama}</option>)}
              </select>

              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowFormModal(false)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', fontWeight: 'bold', fontSize: '12px', color: '#64748b', cursor: 'pointer' }}>Batal</button>
                <button type="submit" style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ASSIGN (SIMPLE) */}
      {showAssignModal && selectedDivisi && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '16px', display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '15px', fontWeight: '800', margin: 0 }}>Anggota {selectedDivisi.nama}</h2>
                <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0' }}>Pilih karyawan untuk divisi ini</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} style={{ background: 'none', border: 'none', fontSize: '18px', color: '#94a3b8', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeUsers.map(u => (
                <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px', cursor: 'pointer', borderBottom: '1px solid #f8fafc' }}>
                  <input type="checkbox" checked={selectedUserIds.includes(u.id)} onChange={() => setSelectedUserIds(prev => prev.includes(u.id) ? prev.filter(i => i !== u.id) : [...prev, u.id])} style={{ width: '16px', height: '16px' }} />
                  <div style={{ fontSize: '12px' }}>
                    <div style={{ fontWeight: '600', color: '#1e293b' }}>{u.nama}</div>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>{u.nip}</div>
                  </div>
                </label>
              ))}
            </div>

            <div style={{ padding: '16px 20px', borderTop: '1px solid #f1f5f9' }}>
              <button onClick={handleSaveAssign} disabled={assignLoading} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: assignLoading ? 'not-allowed' : 'pointer' }}>
                {assignLoading ? 'Menyimpan...' : 'Simpan Anggota'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}