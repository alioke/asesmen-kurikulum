<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\AuthorizesOwnedResource;
use App\Http\Controllers\Controller;
use App\Models\PaketUjian;
use App\Models\Soal;
use Illuminate\Http\Request;

/**
 * Paket Soal — kurasi soal (ditarik dari Bank Soal milik dosen sendiri) yang
 * siap dipakai untuk ujian. Terpisah dari Bank Soal: Bank Soal itu gudang,
 * Paket Soal itu yang benar-benar ditautkan ke Sesi Ujian.
 */
class PaketUjianController extends Controller
{
    use AuthorizesOwnedResource;

    public function index(Request $request)
    {
        $user  = $request->user();
        $query = PaketUjian::with(['mataKuliahRef', 'owner:id,name'])->withCount('soals')->orderByDesc('id');
        $query = $this->scopeVisible($query, $user);

        if ($request->filled('mata_kuliah_ref_id')) {
            $query->where('mata_kuliah_ref_id', $request->mata_kuliah_ref_id);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'mata_kuliah_ref_id' => 'required|exists:mata_kuliah_ref,id',
            'nama'                => 'required|string|max:255',
            'deskripsi'           => 'nullable|string',
            'durasi_menit'        => 'nullable|integer|min:1',
        ]);

        $data['owner_id'] = $request->user()->id;

        return response()->json(PaketUjian::create($data)->load('mataKuliahRef'), 201);
    }

    public function show(Request $request, PaketUjian $paketUjian)
    {
        $this->authorizeView($request->user(), $paketUjian);

        return response()->json($paketUjian->load([
            'mataKuliahRef',
            'owner:id,name',
            'soals' => fn ($q) => $q->orderBy('paket_ujian_soal.urutan'),
            'soals.subCpmkRef',
        ]));
    }

    public function update(Request $request, PaketUjian $paketUjian)
    {
        $this->authorizeManage($request->user(), $paketUjian);

        $data = $request->validate([
            'nama'         => 'sometimes|string|max:255',
            'deskripsi'    => 'nullable|string',
            'durasi_menit' => 'nullable|integer|min:1',
            'status'       => 'sometimes|in:draft,aktif,selesai',
        ]);

        $paketUjian->update($data);

        return response()->json($paketUjian->fresh('mataKuliahRef'));
    }

    public function destroy(Request $request, PaketUjian $paketUjian)
    {
        $this->authorizeManage($request->user(), $paketUjian);
        $paketUjian->delete();

        return response()->json(['message' => 'Paket soal dihapus.']);
    }

    /**
     * POST /api/paket-ujian/{paketUjian}/soal
     * Tambah 1 soal dari Bank Soal (pemilik yang sama dengan paket) ke paket ini.
     */
    public function addSoal(Request $request, PaketUjian $paketUjian)
    {
        $this->authorizeManage($request->user(), $paketUjian);

        $data = $request->validate([
            'soal_id' => 'required|exists:soal,id',
            'bobot'   => 'nullable|numeric|min:0.01|max:999.99',
        ]);

        $soal = Soal::with('bankSoal')->findOrFail($data['soal_id']);
        abort_unless($soal->bankSoal->owner_id === $paketUjian->owner_id, 422, 'Soal harus dari Bank Soal milik pemilik paket ini.');
        abort_unless($soal->bankSoal->mata_kuliah_ref_id === $paketUjian->mata_kuliah_ref_id, 422, 'Soal harus dari mata kuliah yang sama dengan paket ini.');

        if ($paketUjian->soals()->where('soal_id', $soal->id)->exists()) {
            return response()->json(['message' => 'Soal ini sudah ada di paket.'], 422);
        }

        $urutan = $paketUjian->soals()->count();
        $paketUjian->soals()->attach($soal->id, ['bobot' => $data['bobot'] ?? 1, 'urutan' => $urutan]);

        return response()->json($paketUjian->fresh(['soals.subCpmkRef']), 201);
    }

    /**
     * PUT /api/paket-ujian/{paketUjian}/soal/{soal}
     */
    public function updateSoal(Request $request, PaketUjian $paketUjian, Soal $soal)
    {
        $this->authorizeManage($request->user(), $paketUjian);

        $data = $request->validate([
            'bobot'  => 'nullable|numeric|min:0.01|max:999.99',
            'urutan' => 'nullable|integer|min:0',
        ]);

        $paketUjian->soals()->updateExistingPivot($soal->id, array_filter($data, fn ($v) => $v !== null));

        return response()->json($paketUjian->fresh(['soals.subCpmkRef']));
    }

    /**
     * DELETE /api/paket-ujian/{paketUjian}/soal/{soal}
     * Keluarkan soal dari paket — soal aslinya di Bank Soal tidak terhapus.
     */
    public function removeSoal(Request $request, PaketUjian $paketUjian, Soal $soal)
    {
        $this->authorizeManage($request->user(), $paketUjian);
        $paketUjian->soals()->detach($soal->id);

        return response()->json(['message' => 'Soal dikeluarkan dari paket.']);
    }
}
