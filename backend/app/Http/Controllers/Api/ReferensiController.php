<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MataKuliahRef;
use App\Models\ProdiRef;
use App\Services\RpsSyncService;
use Illuminate\Http\Request;

class ReferensiController extends Controller
{
    /**
     * Daftar Mata Kuliah hasil sinkronisasi dari RPS, beserta jumlah Sub-CPMK-nya.
     * GET /api/referensi/mata-kuliah?prodi_ref_id=&kurikulum=
     */
    public function index(Request $request)
    {
        $query = MataKuliahRef::with('prodiRef')->withCount('subCpmks')->orderBy('nama');

        if ($request->filled('prodi_ref_id')) {
            $query->where('prodi_ref_id', $request->prodi_ref_id);
        }
        if ($request->filled('kurikulum')) {
            $query->where('kurikulum_nama', $request->kurikulum);
        }

        return response()->json($query->get());
    }

    /**
     * Sub-CPMK lokal (hasil cache sync) milik satu Mata Kuliah — dipakai untuk
     * dropdown tagging saat membuat soal.
     * GET /api/referensi/mata-kuliah/{id}/sub-cpmk
     */
    public function subCpmk(MataKuliahRef $mataKuliahRef)
    {
        return response()->json(
            $mataKuliahRef->subCpmks()->orderBy('kode')->get()
        );
    }

    /**
     * Daftar Prodi hasil sinkronisasi — untuk dropdown filter & assignment
     * kaprodi di halaman Kelola Pengguna.
     * GET /api/referensi/prodi
     */
    public function prodi()
    {
        return response()->json(
            ProdiRef::with('jurusanRef')->orderBy('nama')->get()
        );
    }

    /**
     * Daftar Jurusan hasil sinkronisasi — untuk assignment kepala_jurusan.
     * GET /api/referensi/jurusan
     */
    public function jurusan()
    {
        return response()->json(
            \App\Models\JurusanRef::orderBy('nama')->get()
        );
    }

    /**
     * Daftar nama kurikulum unik dari MK tersinkron — untuk dropdown filter.
     * Cascading terhadap prodi: kalau ?prodi_ref_id= diisi, hanya kurikulum
     * yang punya MK di prodi tsb yang muncul.
     * GET /api/referensi/kurikulum-list?prodi_ref_id=
     */
    public function kurikulumList(Request $request)
    {
        $query = MataKuliahRef::whereNotNull('kurikulum_nama');

        if ($request->filled('prodi_ref_id')) {
            $query->where('prodi_ref_id', $request->prodi_ref_id);
        }

        return response()->json($query->distinct()->orderBy('kurikulum_nama')->pluck('kurikulum_nama'));
    }

    /**
     * Picu sinkronisasi manual dari RPS.
     * POST /api/admin/sync-rps
     */
    public function sync(Request $request, RpsSyncService $service)
    {
        try {
            $result = $service->sync();
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }

        return response()->json([
            'message' => "Sinkronisasi selesai: {$result['jurusan']} jurusan, {$result['prodi']} prodi, "
                . "{$result['mata_kuliah']} mata kuliah, {$result['sub_cpmk']} sub-cpmk.",
            ...$result,
        ]);
    }
}
