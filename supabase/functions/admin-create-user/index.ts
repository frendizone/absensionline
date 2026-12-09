import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // ============================================
    // 1. Verifikasi caller adalah admin
    // ============================================
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Missing Authorization header" }, 401);
    }

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user: caller },
      error: callerErr,
    } = await supabaseUser.auth.getUser();

    if (callerErr || !caller) {
      return json({ error: "Unauthorized: " + (callerErr?.message || "no user") }, 401);
    }

    // Cek role caller di tabel public.users
    const { data: callerProfile, error: profileErr } = await supabaseUser
      .from("users")
      .select("role")
      .eq("id", caller.id)
      .single();

    if (profileErr || callerProfile?.role !== "admin") {
      return json({ error: "Forbidden: hanya admin yang bisa menambah karyawan" }, 403);
    }

    // ============================================
    // 2. Parse payload dari frontend
    // ============================================
    const body = await req.json();
    const { password, ...userData } = body;

    if (!userData.nama || !userData.nip) {
      return json({ error: "nama dan nip wajib diisi" }, 400);
    }

    // ============================================
    // 3. Buat auth user via service_role
    // ============================================
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Cek apakah NIP sudah dipakai
    const { data: existingNip } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("nip", userData.nip)
      .maybeSingle();

    if (existingNip) {
      return json({ error: `NIP ${userData.nip} sudah terdaftar` }, 409);
    }

    // Email: pakai dari form, atau generate dari NIP
    const email = userData.email || `${userData.nip}@internal.local`;

    // Cek apakah email sudah ada di auth.users
    const { data: existingAuth } = await supabaseAdmin.auth.admin.listUsers();
    const emailTaken = existingAuth?.users?.some(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );
    if (emailTaken) {
      return json({ error: `Email ${email} sudah terdaftar di auth` }, 409);
    }

    // Buat auth user
    const { data: authUser, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password: password || "password123",
        email_confirm: true,
        user_metadata: {
          nama: userData.nama,
          nip: userData.nip,
          role: userData.role || "staff",
        },
      });

    if (authErr || !authUser.user) {
      return json({ error: "Gagal buat auth user: " + (authErr?.message || "unknown") }, 400);
    }

    // ============================================
    // 4. Insert ke tabel public.users
    // ============================================
    const { error: dbErr } = await supabaseAdmin.from("users").insert({
      id: authUser.user.id,
      nip: userData.nip,
      nama: userData.nama,
      role: userData.role || "staff",
      bagian: userData.bagian || null,
      jabatan: userData.jabatan || null,
      departemen: userData.departemen || null,
      jenis_kelamin: userData.jenis_kelamin || null,
      tanggal_lahir: userData.tanggal_lahir || null,
      tempat_lahir: userData.tempat_lahir || null,
      nik: userData.nik || null,
      npwp: userData.npwp || null,
      no_hp: userData.no_hp || null,
      email,
      alamat: userData.alamat || null,
      alamat_domisili: userData.alamat_domisili || null,
      agama: userData.agama || null,
      status_pernikahan: userData.status_pernikahan || null,
      pendidikan_terakhir: userData.pendidikan_terakhir || null,
      nama_kontak_darurat: userData.nama_kontak_darurat || null,
      no_hp_kontak_darurat: userData.no_hp_kontak_darurat || null,
      hubungan_kontak_darurat: userData.hubungan_kontak_darurat || null,
      status_kepegawaian: userData.status_kepegawaian || "Kontrak",
      tanggal_masuk: userData.tanggal_masuk || null,
      tanggal_keluar: userData.tanggal_keluar || null,
      no_rekening: userData.no_rekening || null,
      nama_bank: userData.nama_bank || null,
      bpjs_kesehatan: userData.bpjs_kesehatan || null,
      bpjs_ketenagakerjaan: userData.bpjs_ketenagakerjaan || null,
      gaji_pokok: Number(userData.gaji_pokok) || 0,
      tunjangan_jabatan: Number(userData.tunjangan_jabatan) || 0,
      tunjangan_transport: Number(userData.tunjangan_transport) || 0,
      default_shift_id: userData.default_shift_id || null,
      is_active: true,
      updated_by: caller.id,
    });

    if (dbErr) {
      // Rollback: hapus auth user yang sudah dibuat
      await supabaseAdmin.auth.admin.deleteUser(authUser.user.id);
      return json({ error: "Gagal simpan ke tabel users: " + dbErr.message }, 400);
    }

    // ============================================
    // 5. Log ke karyawan_history (opsional)
    // ============================================
    await supabaseAdmin.from("karyawan_history").insert({
      uid: authUser.user.id,
      field_changed: "created",
      new_value: "Karyawan baru dibuat",
      changed_by: caller.id,
      reason: "Pendaftaran karyawan baru oleh admin",
    });

    return json(
      {
        success: true,
        id: authUser.user.id,
        email,
        message: `Karyawan ${userData.nama} berhasil dibuat`,
      },
      200
    );
  } catch (err) {
    return json({ error: "Internal error: " + (err?.message || String(err)) }, 500);
  }
});

// Helper JSON response + CORS
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}