import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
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
      return json(
        { error: "Unauthorized: " + (callerErr?.message || "no user") },
        401
      );
    }

    const { data: callerProfile, error: profileErr } = await supabaseUser
      .from("users")
      .select("role")
      .eq("id", caller.id)
      .single();

    if (profileErr || callerProfile?.role !== "admin") {
      return json({ error: "Forbidden: hanya admin yang bisa ubah password" }, 403);
    }

    // ============================================
    // 2. Parse payload
    // ============================================
    const body = await req.json();
    const { user_id, password } = body;

    if (!user_id || !password) {
      return json({ error: "user_id dan password wajib diisi" }, 400);
    }

    if (password.length < 6) {
      return json({ error: "Password minimal 6 karakter" }, 400);
    }

    // ============================================
    // 3. Cek target user ada di tabel public.users
    // ============================================
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: targetUser, error: targetErr } = await supabaseAdmin
      .from("users")
      .select("id, nama, nip")
      .eq("id", user_id)
      .single();

    if (targetErr || !targetUser) {
      return json({ error: "User tidak ditemukan di tabel users" }, 404);
    }

    // ============================================
    // 4. Update password via service_role
    // ============================================
    const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(
      user_id,
      { password }
    );

    if (updateErr) {
      return json(
        { error: "Gagal update password: " + updateErr.message },
        400
      );
    }

    // ============================================
    // 5. Log ke karyawan_history
    // ============================================
    await supabaseAdmin.from("karyawan_history").insert({
      uid: user_id,
      field_changed: "password",
      old_value: null,
      new_value: "Password diubah oleh admin",
      changed_by: caller.id,
      reason: "Reset password via panel admin",
    });

    return json(
      {
        success: true,
        message: `Password ${targetUser.nama} (${targetUser.nip}) berhasil diubah`,
      },
      200
    );
  } catch (err) {
    return json(
      { error: "Internal error: " + (err?.message || String(err)) },
      500
    );
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}