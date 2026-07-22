<?php

namespace App\Services;

use App\Models\HasilAsesmen;
use App\Models\JawabanUjian;
use App\Models\PercobaanUjian;
use Illuminate\Support\Facades\Log;

/**
 * Menilai satu percobaan ujian setelah mahasiswa submit:
 * 1. Pilihan ganda yang belum dinilai — cocokkan ke opsi_soal.is_benar.
 * 2. Esai yang belum dinilai — minta OpenAI menilai berdasarkan rubrik.
 * 3. Hitung total_skor (rata-rata tertimbang bobot soal) & skor_per_sub_cpmk.
 * 4. Upsert ke hasil_asesmen (byproduct — ini yang nanti ditarik RPS di Fase 4).
 */
class PercobaanScorer
{
    public function __construct(private OpenAiClient $ai)
    {
    }

    public function score(PercobaanUjian $percobaan): void
    {
        $percobaan->load(['jawabans.soal.opsis', 'jawabans.soal.subCpmkRef', 'sesiUjian.paketUjian.soals', 'user']);

        $bobotBySoalId = $percobaan->sesiUjian->paketUjian->soals
            ->keyBy('id')
            ->map(fn ($s) => (float) $s->pivot->bobot);

        foreach ($percobaan->jawabans as $jawaban) {
            if ($jawaban->soal->tipe === 'pilihan_ganda' && $jawaban->is_benar === null) {
                $this->gradePilihanGanda($jawaban);
            } elseif ($jawaban->soal->tipe === 'esai' && $jawaban->skor === null) {
                $this->gradeEsai($jawaban);
            }
        }

        $percobaan->load('jawabans'); // refresh skor yang baru saja ditulis

        $totalBobot = 0.0;
        $totalTertimbang = 0.0;
        $perSubCpmk = []; // sub_cpmk_kode => ['sum' => float, 'count' => int, 'id' => int]

        foreach ($percobaan->jawabans as $jawaban) {
            if ($jawaban->skor === null) {
                continue;
            }
            $bobot = $bobotBySoalId->get($jawaban->soal_id, 1.0);
            $totalBobot += $bobot;
            $totalTertimbang += $jawaban->skor * $bobot;

            $subCpmk = $jawaban->soal->subCpmkRef;
            if ($subCpmk) {
                $perSubCpmk[$subCpmk->id] ??= ['kode' => $subCpmk->kode, 'sum' => 0.0, 'count' => 0];
                $perSubCpmk[$subCpmk->id]['sum'] += $jawaban->skor;
                $perSubCpmk[$subCpmk->id]['count']++;
            }
        }

        $totalSkor = $totalBobot > 0 ? round($totalTertimbang / $totalBobot, 2) : null;
        // Di-key pakai kode (bukan id) supaya langsung cocok dgn field `sub_cpmk` di review jawaban.
        $skorPerSubCpmk = collect($perSubCpmk)
            ->mapWithKeys(fn ($v) => [$v['kode'] => round($v['sum'] / $v['count'], 2)])
            ->toArray();

        $percobaan->update([
            'status'            => 'dinilai',
            'total_skor'        => $totalSkor,
            'skor_per_sub_cpmk' => $skorPerSubCpmk,
        ]);

        $this->upsertHasilAsesmen($percobaan, $perSubCpmk);
    }

    public function gradePilihanGanda(JawabanUjian $jawaban): void
    {
        $opsiId = $jawaban->jawaban['opsi_id'] ?? null;
        $opsiBenar = $jawaban->soal->opsis->firstWhere('is_benar', true);

        $isBenar = $opsiId !== null && $opsiBenar && (int) $opsiId === $opsiBenar->id;

        $jawaban->update([
            'is_benar' => $isBenar,
            'skor'     => $isBenar ? 100 : 0,
        ]);
    }

    private function gradeEsai(JawabanUjian $jawaban): void
    {
        $teks = trim((string) ($jawaban->jawaban['teks'] ?? ''));

        if ($teks === '') {
            $jawaban->update(['skor' => 0, 'ai_feedback' => 'Tidak dijawab.']);
            return;
        }

        $systemPrompt = <<<PROMPT
Anda adalah asisten dosen yang menilai jawaban esai mahasiswa berdasarkan rubrik
penilaian yang diberikan. Beri skor 0-100 sesuai seberapa baik jawaban memenuhi
rubrik, dan feedback singkat (2-3 kalimat) yang membangun untuk mahasiswa.

BALAS HANYA dengan JSON valid, tanpa markdown code block. Format:
{"skor": 85, "feedback": "..."}
PROMPT;

        $rubrik = $jawaban->soal->rubrik ?: 'Tidak ada rubrik spesifik — nilai berdasarkan kelengkapan, ketepatan, dan kedalaman analisis jawaban.';

        $userPrompt = <<<PROMPT
Pertanyaan: {$jawaban->soal->pertanyaan}

Rubrik Penilaian: {$rubrik}

Jawaban Mahasiswa: {$teks}
PROMPT;

        $text = $this->ai->chat([
            ['role' => 'system', 'content' => $systemPrompt],
            ['role' => 'user',   'content' => $userPrompt],
        ], timeout: 45, temperature: 0.3);

        if ($text instanceof \Illuminate\Http\JsonResponse) {
            Log::warning('Gagal menilai esai via AI, diberi skor 0 sementara', ['jawaban_id' => $jawaban->id]);
            $jawaban->update(['skor' => 0, 'ai_feedback' => 'Penilaian otomatis gagal — perlu dinilai manual oleh dosen.']);
            return;
        }

        $text = OpenAiClient::stripMarkdownFence($text);
        $parsed = json_decode($text, true);

        if (json_last_error() !== JSON_ERROR_NONE || !isset($parsed['skor'])) {
            $jawaban->update(['skor' => 0, 'ai_feedback' => 'Penilaian otomatis gagal — perlu dinilai manual oleh dosen.']);
            return;
        }

        $feedback = trim((string) ($parsed['feedback'] ?? ''));

        $jawaban->update([
            'skor'        => max(0, min(100, (float) $parsed['skor'])),
            'ai_feedback' => $feedback !== '' ? $feedback : 'Skor diberikan otomatis oleh AI; tidak ada catatan tambahan.',
        ]);
    }

    private function upsertHasilAsesmen(PercobaanUjian $percobaan, array $perSubCpmk): void
    {
        $nrp = $percobaan->user->nrp;
        if (!$nrp) {
            return; // bukan akun mahasiswa dgn NRP (tidak seharusnya terjadi)
        }

        foreach ($perSubCpmk as $subCpmkId => $v) {
            HasilAsesmen::updateOrCreate(
                [
                    'nrp'             => $nrp,
                    'sub_cpmk_ref_id' => $subCpmkId,
                    'sesi_ujian_id'   => $percobaan->sesi_ujian_id,
                ],
                [
                    'skor'        => round($v['sum'] / $v['count'], 2),
                    'computed_at' => now(),
                ]
            );
        }
    }
}
