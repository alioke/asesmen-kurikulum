<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Kelola Pengguna (admin only) — ubah role & assign prodi (kaprodi) / jurusan
 * (kepala_jurusan). Akun sendiri dibuat otomatis via CAS (lihat AuthController::casLogin)
 * atau login email/password untuk admin awal (seeder); halaman ini hanya menaikkan/
 * menurunkan wewenang akun yang sudah ada.
 */
class UserController extends Controller
{
    private const ROLES = ['admin', 'dosen', 'kaprodi', 'kepala_jurusan', 'mahasiswa'];

    public function index()
    {
        return response()->json(
            User::with(['roles', 'prodiRef', 'jurusanRef'])->orderBy('name')->get()
        );
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'role'            => 'required|in:' . implode(',', self::ROLES),
            'prodi_ref_id'    => 'required_if:role,kaprodi|nullable|exists:prodi_ref,id',
            'jurusan_ref_id'  => 'required_if:role,kepala_jurusan|nullable|exists:jurusan_ref,id',
        ]);

        $user->syncRoles([$data['role']]);
        $user->update([
            'prodi_ref_id'   => $data['role'] === 'kaprodi' ? $data['prodi_ref_id'] : null,
            'jurusan_ref_id' => $data['role'] === 'kepala_jurusan' ? $data['jurusan_ref_id'] : null,
        ]);

        return response()->json($user->fresh(['roles', 'prodiRef', 'jurusanRef']));
    }
}
