import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminDivisi() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [divisiList, setDivisiList] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  // State Modal Form (Tambah/Edit)
  const [showFormModal, setShowFormModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({ id: null, nama: '', deskripsi: '', kepala_divisi_id: '', is_active: true });

  // State Modal Assign Karyawan
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDivisi, setSelectedDivisi] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    // Ambil data divisi beserta statistik karyawan
    const { data: divisi, error: errDiv } = await supabase.from('v_statistik_divisi').select('*').order('nama');
    // Ambil semua data user (untuk form kepala divisi & assign)
    const { data: users, error: errUsr } = await supabase.from('users').select('id, nama, nip, bagian, departemen, role, is_active').order('nama');

    if (!errDiv && divisi) setDivisiList(divisi);
    if (!errUsr && users) setAllUsers(users);
    setLoading(false);
  };

  // ============================================
  // CRUD DIVISI
  // ============================================
  const handleOpenForm = (divisi = null) => {
    if (divisi) {
      setFormData({ 
        id: divisi.id, 
        nama: divisi.nama, 
        deskripsi: divisi.deskripsi || '', 
        kepala_divisi_id: divisi.kepala_divisi_id || '', 
        is_active: divisi.is_active 
      });
      setIsEdit(true);
    } else {
      setFormData({ id: null, nama: '', deskripsi: '', kepala_divisi_id: '', is_active: true });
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
      kepala_divisi_id: formData.kepala_divisi_id || null,
      is_active: formData.is_active
    };

    if (isEdit) {
      // UPDATE
      const { error } = await supabase.from('divisi').update(payload).eq('id', formData.id);
      if (error) {
        showToast('Gagal update divisi: ' + error.message, 'error');
        return;
      }
      showToast('Divisi berhasil diperbarui', 'success');
    } else {
      // INSERT
      const { error } = await supabase.from('divisi').insert(payload);
      if (error) {
        if (error.code === '23505') showToast('Nama divisi sudah ada!', 'error');
        else showToast('Gagal menambah divisi: ' + error.message, 'error');
        return;
      }
      showToast('Divisi baru berhasil ditambahkan', 'success');
    }

    setShowFormModal(false);
    fetchData();
  };

  const handleDeleteDivisi = async (divisi) => {
    if (divisi.jumlah_karyawan > 0) {
      return showToast(`Tidak bisa hapus! Masih ada ${divisi.jumlah_karyawan} karyawan di divisi ini.`, 'warning');
    }
    if (!confirm(`Hapus divisi "${divisi.nama}"?`)) return;

    const { error } = await supabase.from('divisi').delete().eq('id', divisi.id);
    if (error) {
      showToast('Gagal menghapus: ' + error.message, 'error');
    } else {
      showToast('Divisi dihapus', 'success');
      fetchData();
    }
  };

  // ============================================
  // ASSIGN KARYAWAN KE DIVISI
  // ============================================
  const handleOpenAssign = (divisi) => {
    setSelectedDivisi(divisi);
    // Pre-select karyawan yang sudah ada di divisi ini
    const alreadyIn = allUsers.filter(u => (u.bagian === divisi.nama || u.departemen === divisi.nama) && u.is_active !== false).map(u => u.id);
    setSelectedUserIds(alreadyIn);
    setShowAssignModal(true);
  };

  const handleToggleUser = (id) => {
    setSelectedUserIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleSaveAssign = async () => {
    setAssignLoading(true);
    
    // Logic: 
    // 1. Karyawan yang DICENTANG -> update `bagian` jadi nama divisi ini.
    // 2. Karyawan yang SEBELUMNYA ada di divisi ini tapi TIDAK DICENTANG -> kosongkan `bagian` (jadi null) atau tetap? 
    // Di sini kita set null agar tidak nyangkut di divisi ini.
    
    // A. Lepas centang (hapus dari divisi ini)
    const previouslyIn = allUsers.filter(u => (u.bagian === selectedDivisi.nama || u.departemen === selectedDivisi.nama) && u.is_active !== false).map(u => u.id);
    const toRemove = previouslyIn.filter(id => !selectedUserIds.includes(id));
    
    if (toRemove.length > 0) {
      await supabase.from('users').update({ bagian: null, departemen: null }).in('id', toRemove);
    }

    // B. Tambah centang baru (atau update yang sudah ada)
    if (selectedUserIds.length > 0) {
      // Kita update `bagian` dan `departemen` sekaligus agar sinkron
      await supabase.from('users').update({ 
        bagian: selectedDivisi.nama,
        departemen: selectedDivisi.nama
      }).in('id', selectedUserIds);
    }

    setAssignLoading(false);
    showToast(`Anggota divisi ${selectedDivisi.nama} berhasil diperbarui`, 'success');
    setShowAssignModal(false);
    fetchData();
  };

  // ============================================
  // RENDER
  // ============================================
  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Manajemen Divisi</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelola departemen & anggota</p>
        </div>
        <button onClick={() => handleOpenForm()} style={{ background: '#10b981', border: 'none', color: 'white', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px' }}>+ Divisi</button>
      </div>

      <div style={{ padding: '20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>Memuat data...</div>
        ) : divisiList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '16px', color: '#94a3b8', fontSize: '13px' }}>
            Belum ada divisi. Klik "+ Divisi" untuk menambah.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {divisiList.map((d) => (
              <div key={d.id} style={{ background: 'white', borderRadius: '16px', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: `4px solid ${d.is_active ? '#3b82f6' : '#94a3b8'}`, opacity: d.is_active ? 1 : 0.7 }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#1e293b' }}>
                      {d.nama} {!d.is_active && <span style={{ fontSize: '9px', color: '#ef4444', background: '#fee2e2', padding: '2px 6px', borderRadius: '4px', verticalAlign: 'middle', marginLeft: '6px' }}>NONAKTIF</span>}
                    </h3>
                    {d.deskripsi && <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#64748b' }}>{d.deskripsi}</p>}
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button onClick={() => handleOpenForm(d)} title="Edit" style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}>✏️</button>
                    <button onClick={() => handleDeleteDivisi(d)} title="Hapus" style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}>🗑️</button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '12px', background: '#f8fafc', padding: '10px', borderRadius: '10px' }}>
                  <div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#3b82f6' }}>{d.jumlah_karyawan}</div>
                    <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '600' }}>Karyawan</div>
                  </div>
                  <div style={{ width: '1px', height: '24px', background: '#e2e8f0' }}></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>Kepala Divisi:</div>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>{d.nama_kepala_divisi || '-'}</div>
                  </div>
                </div>

                <button 
                  onClick={() => handleOpenAssign(d)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', color: '#1e293b', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
                >
                  👥 Kelola Anggota
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL FORM DIVISI */}
      {showFormModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '20px', padding: '24px', animation: 'slideUp 0.3s ease' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1e293b', margin: '0 0 16px 0' }}>
              {isEdit ? 'Edit Divisi' : 'Tambah Divisi'}
            </h2>
            
            <form onSubmit={handleSubmitDivisi} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Nama Divisi *</label>
                <input type="text" value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} placeholder="Contoh: Produksi, HRD, Marketing" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', boxSizing: 'border-box' }} required />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Deskripsi</label>
                <textarea value={formData.deskripsi} onChange={e => setFormData({...formData, deskripsi: e.target.value})} rows="2" placeholder="Tugas singkat divisi ini..." style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', resize: 'none', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Kepala Divisi</label>
                <select value={formData.kepala_divisi_id} onChange={e => setFormData({...formData, kepala_divisi_id: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', backgroundColor: '#f8fafc', boxSizing: 'border-box' }}>
                  <option value="">- Tidak ada -</option>
                  {allUsers.filter(u => u.is_active !== false).map(u => (
                    <option key={u.id} value={u.id}>{u.nama} ({u.role})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <input type="checkbox" id="statusDivisi" checked={formData.is_active} onChange={e => setFormData({...formData, is_active: e.target.checked})} style={{ width: '16px', height: '16px' }} />
                <label htmlFor="statusDivisi" style={{ fontSize: '12px', fontWeight: '600', color: '#475569', cursor: 'pointer' }}>Divisi Aktif</label>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowFormModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: 'pointer' }}>Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ASSIGN KARYAWAN */}
      {showAssignModal && selectedDivisi && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
          <div style={{ background: 'white', width: '100%', maxWidth: '420px', borderRadius: '20px', display: 'flex', flexDirection: 'column', maxHeight: '85vh', animation: 'slideUp 0.3s ease' }}>
            
            <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: '900', color: '#1e293b', margin: 0 }}>Kelola Anggota</h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>Divisi: {selectedDivisi.nama}</p>
              </div>
              <button onClick={() => setShowAssignModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>

            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '12px' }}>Centang karyawan yang ingin dimasukkan ke divisi ini.</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {allUsers.filter(u => u.is_active !== false).map(u => (
                  <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', cursor: 'pointer', fontSize: '12px', borderBottom: '1px dashed #f1f5f9', background: selectedUserIds.includes(u.id) ? '#eff6ff' : 'transparent', borderRadius: '6px' }}>
                    <input type="checkbox" checked={selectedUserIds.includes(u.id)} onChange={() => handleToggleUser(u.id)} style={{ width: '16px', height: '16px' }} />
                    <div>
                      <div style={{ fontWeight: '600', color: '#334155' }}>{u.nama}</div>
                      <div style={{ fontSize: '10px', color: '#94a3b8' }}>{u.nip} · {u.bagian || 'Belum ada divisi'}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowAssignModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleSaveAssign} disabled={assignLoading} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', cursor: assignLoading ? 'not-allowed' : 'pointer' }}>{assignLoading ? 'Menyimpan...' : 'Simpan Anggota'}</button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}