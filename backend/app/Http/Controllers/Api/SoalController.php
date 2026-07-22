<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\AuthorizesOwnedResource;
use App\Http\Controllers\Controller;
use App\Models\BankSoal;
use App\Models\Soal;
use App\Services\SoalWriter;
use Illuminate\Http\Request;

class SoalController extends Controller
{
    use AuthorizesOwnedResource;

    public function __construct(private SoalWriter $writer)
    {
    }

    /**
     * GET /api/bank-soal/{bankSoal}/soal
     */
    public function index(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeView($request->user(), $bankSoal);

        return response()->json(
            $bankSoal->soals()->with(['subCpmkRef', 'opsis'])->orderBy('urutan')->get()
        );
    }

    /**
     * POST /api/bank-soal/{bankSoal}/soal
     * Body: { sub_cpmk_ref_id?, tipe, pertanyaan, pembahasan?, tingkat_kesulitan?, rubrik?,
     *         opsi?: [{ konten, is_benar }] }  — opsi wajib untuk tipe=pilihan_ganda
     */
    public function store(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeManage($request->user(), $bankSoal);
        $data = $this->validatedPayload($request);

        $soal = $this->writer->create($bankSoal, $data, $request->user()->id);

        return response()->json($soal->load(['subCpmkRef', 'opsis']), 201);
    }

    public function show(Request $request, BankSoal $bankSoal, Soal $soal)
    {
        $this->authorizeView($request->user(), $bankSoal);
        $this->authorizeBelongs($bankSoal, $soal);

        return response()->json($soal->load(['subCpmkRef', 'opsis']));
    }

    public function update(Request $request, BankSoal $bankSoal, Soal $soal)
    {
        $this->authorizeManage($request->user(), $bankSoal);
        $this->authorizeBelongs($bankSoal, $soal);
        $data = $this->validatedPayload($request);

        $soal = $this->writer->update($soal, $data);

        return response()->json($soal->fresh(['subCpmkRef', 'opsis']));
    }

    public function destroy(Request $request, BankSoal $bankSoal, Soal $soal)
    {
        $this->authorizeManage($request->user(), $bankSoal);
        $this->authorizeBelongs($bankSoal, $soal);
        $soal->delete();

        return response()->json(['message' => 'Soal dihapus.']);
    }

    private function validatedPayload(Request $request): array
    {
        return $request->validate([
            'sub_cpmk_ref_id'   => 'nullable|exists:sub_cpmk_ref,id',
            'tipe'              => 'required|in:pilihan_ganda,esai',
            'pertanyaan'        => 'required|string',
            'pembahasan'        => 'nullable|string',
            'tingkat_kesulitan' => 'nullable|in:mudah,sedang,sulit',
            'rubrik'            => 'nullable|string',
            'opsi'                    => 'required_if:tipe,pilihan_ganda|array|min:2',
            'opsi.*.konten'           => 'required_with:opsi|string',
            'opsi.*.is_benar'         => 'boolean',
        ]);
    }

    private function authorizeBelongs(BankSoal $bankSoal, Soal $soal): void
    {
        abort_unless($soal->bank_soal_id === $bankSoal->id, 404);
    }
}
