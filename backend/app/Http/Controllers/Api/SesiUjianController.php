<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaketUjian;
use App\Models\SesiUjian;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Sesi Ujian — jadwal ujian yang menautkan satu Paket Soal, dibagikan ke
 * mahasiswa lewat kode akses (bukan sistem kelas/roster).
 */
class SesiUjianController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = SesiUjian::with(['paketUjian.mataKuliahRef', 'creator:id,name'])
            ->withCount('percobaanUjians')
            ->orderByDesc('id');

        if (!$user->hasRole('admin')) {
            $query->whereHas('paketUjian', function ($q) use ($user) {
                if ($user->hasRole('kepala_jurusan')) {
                    $q->whereHas('mataKuliahRef.prodiRef', fn ($qq) => $qq->where('jurusan_ref_id', $user->jurusan_ref_id));
                } elseif ($user->hasRole('kaprodi')) {
                    $q->whereHas('mataKuliahRef', fn ($qq) => $qq->where('prodi_ref_id', $user->prodi_ref_id));
                } else {
                    $q->where('owner_id', $user->id);
                }
            });
        }

        if ($request->filled('paket_ujian_id')) {
            $query->where('paket_ujian_id', $request->paket_ujian_id);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'paket_ujian_id' => 'required|exists:paket_ujian,id',
            'judul'           => 'required|string|max:255',
            'mulai_at'        => 'nullable|date',
            'selesai_at'      => 'nullable|date|after_or_equal:mulai_at',
        ]);

        $paketUjian = PaketUjian::findOrFail($data['paket_ujian_id']);
        $this->authorizeManagePaket($request->user(), $paketUjian);
        abort_if($paketUjian->soals()->count() === 0, 422, 'Paket soal ini belum punya soal.');

        $sesi = SesiUjian::create([
            ...$data,
            'created_by' => $request->user()->id,
            'kode_akses' => $this->generateKodeAkses(),
            'status'     => 'pending',
        ]);

        return response()->json($sesi->load('paketUjian'), 201);
    }

    public function show(Request $request, SesiUjian $sesiUjian)
    {
        $this->authorizeViewSesi($request->user(), $sesiUjian);

        return response()->json($sesiUjian->load(['paketUjian.mataKuliahRef', 'creator:id,name']));
    }

    public function update(Request $request, SesiUjian $sesiUjian)
    {
        $this->authorizeManageSesi($request->user(), $sesiUjian);

        $data = $request->validate([
            'judul'      => 'sometimes|string|max:255',
            'status'     => 'sometimes|in:pending,aktif,selesai,dibatalkan',
            'mulai_at'   => 'nullable|date',
            'selesai_at' => 'nullable|date|after_or_equal:mulai_at',
        ]);

        $sesiUjian->update($data);

        return response()->json($sesiUjian->fresh('paketUjian'));
    }

    public function destroy(Request $request, SesiUjian $sesiUjian)
    {
        $this->authorizeManageSesi($request->user(), $sesiUjian);
        $sesiUjian->delete();

        return response()->json(['message' => 'Sesi ujian dihapus.']);
    }

    /**
     * GET /api/sesi-ujian/{sesiUjian}/percobaan
     * Daftar mahasiswa yang sedang/sudah mengerjakan sesi ini + skor — oversight dosen.
     */
    public function percobaan(Request $request, SesiUjian $sesiUjian)
    {
        $this->authorizeViewSesi($request->user(), $sesiUjian);

        return response()->json(
            $sesiUjian->percobaanUjians()->with('user:id,name,nrp')->orderByDesc('id')->get()
        );
    }

    private function generateKodeAkses(): string
    {
        do {
            $kode = Str::upper(Str::random(6));
        } while (SesiUjian::where('kode_akses', $kode)->exists());

        return $kode;
    }

    private function authorizeManagePaket(User $user, PaketUjian $paketUjian): void
    {
        abort_unless($user->hasRole('admin') || $paketUjian->owner_id === $user->id, 403, 'Bukan paket soal Anda.');
    }

    private function authorizeManageSesi(User $user, SesiUjian $sesiUjian): void
    {
        abort_unless($user->hasRole('admin') || $sesiUjian->paketUjian->owner_id === $user->id, 403, 'Bukan sesi ujian Anda.');
    }

    private function authorizeViewSesi(User $user, SesiUjian $sesiUjian): void
    {
        if ($user->hasRole('admin') || $sesiUjian->paketUjian->owner_id === $user->id) {
            return;
        }
        if ($user->hasRole('kepala_jurusan')) {
            abort_unless(
                $sesiUjian->paketUjian->mataKuliahRef?->prodiRef?->jurusan_ref_id === $user->jurusan_ref_id
                && $user->jurusan_ref_id !== null,
                403,
                'Anda tidak punya akses ke sesi ujian ini.'
            );
            return;
        }
        if ($user->hasRole('kaprodi')) {
            abort_unless(
                $sesiUjian->paketUjian->mataKuliahRef?->prodi_ref_id === $user->prodi_ref_id
                && $user->prodi_ref_id !== null,
                403,
                'Anda tidak punya akses ke sesi ujian ini.'
            );
            return;
        }

        abort(403, 'Anda tidak punya akses ke sesi ujian ini.');
    }
}
