<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\AuthorizesOwnedResource;
use App\Http\Controllers\Controller;
use App\Models\BankSoal;
use App\Models\SubCpmkRef;
use App\Services\OpenAiClient;
use App\Services\SoalWriter;
use Illuminate\Http\Request;

/**
 * Generate soal pakai OpenAI, pola preview/save dua langkah — sama seperti
 * AiController di RPS (generate() hanya preview, save() baru menulis ke DB).
 */
class AiSoalController extends Controller
{
    use AuthorizesOwnedResource;

    public function __construct(private SoalWriter $writer, private OpenAiClient $ai)
    {
    }

    /**
     * POST /api/bank-soal/{bankSoal}/soal/ai-generate
     * Body: { sub_cpmk_ref_id, jumlah?, tipe, tingkat_kesulitan?, materi? }
     * Mengembalikan preview JSON — belum disimpan.
     */
    public function generate(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeManage($request->user(), $bankSoal);

        $data = $request->validate([
            'sub_cpmk_ref_id'   => 'required|exists:sub_cpmk_ref,id',
            'jumlah'            => 'nullable|integer|min:1|max:10',
            'tipe'              => 'required|in:pilihan_ganda,esai',
            'tingkat_kesulitan' => 'nullable|in:mudah,sedang,sulit',
            'materi'            => 'nullable|string|max:5000',
        ]);

        $subCpmk = SubCpmkRef::findOrFail($data['sub_cpmk_ref_id']);
        abort_unless($subCpmk->mata_kuliah_ref_id === $bankSoal->mata_kuliah_ref_id, 422, 'Sub-CPMK tidak sesuai mata kuliah bank soal ini.');

        $jumlah           = $data['jumlah'] ?? 3;
        $tipe             = $data['tipe'];
        $tingkatKesulitan = $data['tingkat_kesulitan'] ?? 'sedang';
        $mataKuliah       = $bankSoal->mataKuliahRef;

        [$systemPrompt, $userPrompt] = $this->buildPrompts($mataKuliah->nama, $subCpmk, $jumlah, $tipe, $tingkatKesulitan, $data['materi'] ?? null);

        $text = $this->ai->chat([
            ['role' => 'system', 'content' => $systemPrompt],
            ['role' => 'user',   'content' => $userPrompt],
        ]);
        if ($text instanceof \Illuminate\Http\JsonResponse) {
            return $text;
        }

        $text = OpenAiClient::stripMarkdownFence($text);

        $parsed = json_decode($text, true);
        if (json_last_error() !== JSON_ERROR_NONE || !isset($parsed['soal']) || !is_array($parsed['soal'])) {
            return response()->json(['message' => 'Respons AI tidak valid. Coba lagi.', 'raw' => $text], 422);
        }

        // Enforcement server-side: tipe/tingkat_kesulitan/sub_cpmk_ref_id ikut request,
        // bukan dipercaya dari AI. Untuk PG, pastikan tepat satu opsi benar.
        $soal = array_map(function ($item) use ($tipe, $tingkatKesulitan, $subCpmk) {
            $row = [
                'sub_cpmk_ref_id'   => $subCpmk->id,
                'tipe'              => $tipe,
                'pertanyaan'        => $item['pertanyaan'] ?? '',
                'pembahasan'        => $item['pembahasan'] ?? null,
                'tingkat_kesulitan' => $tingkatKesulitan,
                'rubrik'            => $tipe === 'esai' ? ($item['rubrik'] ?? null) : null,
            ];

            if ($tipe === 'pilihan_ganda') {
                $opsi = array_values($item['opsi'] ?? []);
                $benarIdx = null;
                foreach ($opsi as $i => $o) {
                    if (!empty($o['is_benar'])) {
                        $benarIdx = $benarIdx ?? $i; // hanya opsi benar PERTAMA yang dihitung
                    }
                }
                $row['opsi'] = array_map(fn ($o, $i) => [
                    'konten'   => $o['konten'] ?? '',
                    'is_benar' => $i === ($benarIdx ?? 0),
                ], $opsi, array_keys($opsi));
            }

            return $row;
        }, array_slice($parsed['soal'], 0, $jumlah));

        return response()->json(['soal' => $soal]);
    }

    /**
     * POST /api/bank-soal/{bankSoal}/soal/ai-save
     * Body: { soal: [ { sub_cpmk_ref_id, tipe, pertanyaan, pembahasan?, tingkat_kesulitan, rubrik?, opsi? } ] }
     * Simpan soal yang sudah direview dosen (bisa subset dari hasil generate).
     */
    public function save(Request $request, BankSoal $bankSoal)
    {
        $this->authorizeManage($request->user(), $bankSoal);

        $data = $request->validate([
            'soal'                        => 'required|array|min:1',
            'soal.*.sub_cpmk_ref_id'      => 'nullable|exists:sub_cpmk_ref,id',
            'soal.*.tipe'                 => 'required|in:pilihan_ganda,esai',
            'soal.*.pertanyaan'           => 'required|string',
            'soal.*.pembahasan'           => 'nullable|string',
            'soal.*.tingkat_kesulitan'    => 'nullable|in:mudah,sedang,sulit',
            'soal.*.rubrik'               => 'nullable|string',
            'soal.*.opsi'                 => 'required_if:soal.*.tipe,pilihan_ganda|array|min:2',
            'soal.*.opsi.*.konten'        => 'required_with:soal.*.opsi|string',
            'soal.*.opsi.*.is_benar'      => 'boolean',
        ]);

        $created = [];
        foreach ($data['soal'] as $item) {
            $created[] = $this->writer->create($bankSoal, $item, $request->user()->id, sumber: 'ai');
        }

        $collection = \App\Models\Soal::query()->whereIn('id', collect($created)->pluck('id'))
            ->with(['subCpmkRef', 'opsis'])
            ->orderBy('urutan')
            ->get();

        return response()->json($collection, 201);
    }

    /** @return array{0: string, 1: string} [systemPrompt, userPrompt] */
    private function buildPrompts(string $mataKuliahNama, SubCpmkRef $subCpmk, int $jumlah, string $tipe, string $tingkatKesulitan, ?string $materi): array
    {
        if ($tipe === 'pilihan_ganda') {
            $systemPrompt = <<<PROMPT
Anda adalah asisten akademik yang membantu dosen menyusun butir soal ujian sesuai
standar OBE (Outcome-Based Education) di Indonesia. Setiap soal HARUS mengukur
langsung ketercapaian Sub-CPMK yang diberikan.

Tugas Anda: buat {$jumlah} soal PILIHAN GANDA tingkat kesulitan "{$tingkatKesulitan}".

Aturan setiap soal:
- Relevan langsung dengan deskripsi Sub-CPMK yang diberikan
- Tepat 4 opsi jawaban, HANYA SATU yang benar (is_benar: true)
- Sertakan pembahasan singkat kenapa jawaban itu benar

BALAS HANYA dengan JSON valid, tanpa penjelasan, tanpa markdown code block. Format:
{
  "soal": [
    {
      "pertanyaan": "...",
      "opsi": [
        {"konten": "...", "is_benar": true},
        {"konten": "...", "is_benar": false},
        {"konten": "...", "is_benar": false},
        {"konten": "...", "is_benar": false}
      ],
      "pembahasan": "..."
    }
  ]
}
PROMPT;
        } else {
            $systemPrompt = <<<PROMPT
Anda adalah asisten akademik yang membantu dosen menyusun butir soal ujian sesuai
standar OBE (Outcome-Based Education) di Indonesia. Setiap soal HARUS mengukur
langsung ketercapaian Sub-CPMK yang diberikan.

Tugas Anda: buat {$jumlah} soal ESAI tingkat kesulitan "{$tingkatKesulitan}".

Aturan setiap soal:
- Relevan langsung dengan deskripsi Sub-CPMK yang diberikan
- Sertakan rubrik penilaian singkat (kriteria/poin penilaian, bukan cuma "benar/salah")

BALAS HANYA dengan JSON valid, tanpa penjelasan, tanpa markdown code block. Format:
{
  "soal": [
    {
      "pertanyaan": "...",
      "rubrik": "...",
      "pembahasan": "..."
    }
  ]
}
PROMPT;
        }

        $materiBlock = $materi ? "\nKonteks/materi tambahan dari dosen:\n{$materi}" : '';

        $userPrompt = <<<PROMPT
Mata Kuliah: {$mataKuliahNama}
Sub-CPMK   : {$subCpmk->kode} — {$subCpmk->deskripsi}{$materiBlock}

Buat {$jumlah} soal sesuai aturan di atas.
PROMPT;

        return [$systemPrompt, $userPrompt];
    }
}
