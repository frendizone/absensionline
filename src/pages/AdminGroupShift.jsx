import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminGroupShift() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [divisiList, setDivisiList] = useState([]);
  
  const [form, setForm] = useState({ id: null, nama_group: '', bagian: '' });
  const [isEdit, setIsEdit] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: g } = await supabase.from('group_shift').select('*').order('nama_group');
    const { data: d } = await supabase.from('divisi').select('nama');
    if (g) setGroups(g);
    if (d) setDivisiList(d);
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama_group || !form.bagian) return showToast('Lengkapi data!', 'warning');

    if (isEdit) {
      const { error } = await supabase.from('group_shift').update({ nama_group: form.nama_group, bagian: form.bagian }).eq('id', form.id);
      if (!error) { showToast('Grup diperbarui!', 'success'); resetForm(); fetchData(); }
    } else {
      const { error } = await supabase.from('group_shift').insert({ nama_group: form.nama_group, bagian: form.bagian });
      if (!error) { showToast('Grup ditambahkan!', 'success'); resetForm(); fetchData(); }
    }
  };

  const handleDelete = async (id, nama) => {
    if (!confirm(`Hapus grup "${nama}"?`)) return;
    const { error } = await supabase.from('group_shift').delete().eq('id', id);
    if (!error) { showToast('Grup dihapus!', 'success'); fetchData(); }
  };

  const resetForm = () => { setForm({ id: null, nama_group: '', bagian: '' }); setIsEdit(false); };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/shift')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Group / Tim</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Kelompok kerja per bagian</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '16px', color: '#1e293b' }}>{isEdit ? 'Edit Grup' : 'Tambah Grup Baru'}</h3>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Nama Group / Tim</label>
              <input type="text" placeholder="Contoh: Tim A, Regu Malam" value={form.nama_group} onChange={(e) => setForm({...form, nama_group: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Bagian / Divisi</label>
              <select value={form.bagian} onChange={(e) => setForm({...form, bagian: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }} required>
                <option value="" disabled>Pilih Divisi...</option>
                {divisiList.map((d, i) => <option key={i} value={d.nama}>{d.nama}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              {isEdit && <button type="button" onClick={resetForm} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', color: '#64748b', fontWeight: 'bold' }}>Batal</button>}
              <button type="submit" style={{ flex: 1, background: isEdit ? '#f59e0b' : '#10b981', color: 'white', padding: '10px', borderRadius: '8px', border: 'none', fontWeight: 'bold' }}>{isEdit ? 'Update' : 'Tambah'}</button>
            </div>
          </form>
        </div>

        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1e293b' }}>Daftar Group</h3>
        {loading ? <p style={{ textAlign: 'center', fontSize: '13px', color: '#64748b' }}>Memuat...</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {groups.map((g) => (
              <div key={g.id} style={{ background: 'white', padding: '14px 16px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #8b5cf6' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b' }}>{g.nama_group}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Bagian: {g.bagian}</div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button onClick={() => { setForm(g); setIsEdit(true); window.scrollTo(0,0); }} style={{ background: '#eff6ff', border: 'none', color: '#2563eb', padding: '6px', borderRadius: '8px', cursor: 'pointer' }}>✏️</button>
                  <button onClick={() => handleDelete(g.id, g.nama_group)} style={{ background: '#fef2f2', border: 'none', color: '#ef4444', padding: '6px', borderRadius: '8px', cursor: 'pointer' }}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}