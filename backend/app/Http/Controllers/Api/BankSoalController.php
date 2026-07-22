<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\AuthorizesOwnedResource;
use App\Http\Controllers\Controller;
use App\Models\BankSoal;
use Illuminate\Http\Request;

class BankSoalController extends Controller
{
    use AuthorizesOwnedResource;

    /**
     * GET /api/bank-soal?mata_kuliah_ref_id=
     * Admin: semua. Dosen: miliknya sendiri. Kaprodi/kepala_jurusan: semua
     * bank soal dalam lingkup prodi/jurusannya (read-only oversight).
     */
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = BankSoal::with(['mataKuliahRef', 'owner:id,name'])->withCount('soals')->orderByDesc('id');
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
        ]);

        $data['owner_id'] = $request->user()->id;

        return response()->json(BankSoal::create($data)->load('mataKuliahRef'), 201);
    }

    public function show(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeView($request->user(), $bankSoal);

        return response()->json($bankSoal->load(['mataKuliahRef', 'owner:id,name', 'soals.subCpmkRef', 'soals.opsis']));
    }

    public function update(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeManage($request->user(), $bankSoal);

        $data = $request->validate([
            'nama'      => 'sometimes|string|max:255',
            'deskripsi' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);

        $bankSoal->update($data);

        return response()->json($bankSoal->fresh('mataKuliahRef'));
    }

    public function destroy(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeManage($request->user(), $bankSoal);
        $bankSoal->delete();

        return response()->json(['message' => 'Bank soal dihapus.']);
    }
}
