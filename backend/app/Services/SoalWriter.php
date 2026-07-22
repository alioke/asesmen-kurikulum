<?php

namespace App\Services;

use App\Models\BankSoal;
use App\Models\OpsiSoal;
use App\Models\Soal;
use Illuminate\Support\Facades\DB;

/**
 * Membuat/mengupdate satu Soal + opsi jawabannya. Dipakai bersama oleh
 * SoalController (input manual dosen) dan AiSoalController (hasil generate AI)
 * supaya logikanya tidak dobel.
 */
class SoalWriter
{
    private const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

    public function create(BankSoal $bankSoal, array $data, int $createdBy, string $sumber = 'manual'): Soal
    {
        return DB::transaction(function () use ($data, $bankSoal, $createdBy, $sumber) {
            $soal = Soal::create([
                'bank_soal_id'      => $bankSoal->id,
                'sub_cpmk_ref_id'   => $data['sub_cpmk_ref_id'] ?? null,
                'tipe'              => $data['tipe'],
                'pertanyaan'        => $data['pertanyaan'],
                'pembahasan'        => $data['pembahasan'] ?? null,
                'tingkat_kesulitan' => $data['tingkat_kesulitan'] ?? 'sedang',
                'rubrik'            => $data['rubrik'] ?? null,
                'sumber'            => $sumber,
                'urutan'            => $bankSoal->soals()->count(),
                'created_by'        => $createdBy,
            ]);

            $this->syncOpsi($soal, $data['opsi'] ?? []);

            return $soal;
        });
    }

    public function update(Soal $soal, array $data): Soal
    {
        DB::transaction(function () use ($soal, $data) {
            $soal->update([
                'sub_cpmk_ref_id'   => $data['sub_cpmk_ref_id'] ?? null,
                'tipe'              => $data['tipe'],
                'pertanyaan'        => $data['pertanyaan'],
                'pembahasan'        => $data['pembahasan'] ?? null,
                'tingkat_kesulitan' => $data['tingkat_kesulitan'] ?? 'sedang',
                'rubrik'            => $data['rubrik'] ?? null,
            ]);

            $this->syncOpsi($soal, $data['opsi'] ?? []);
        });

        return $soal;
    }

    /** Replace semua opsi soal (delete + recreate) — sederhana untuk create maupun update. */
    private function syncOpsi(Soal $soal, array $opsiList): void
    {
        OpsiSoal::where('soal_id', $soal->id)->delete();

        if ($soal->tipe !== 'pilihan_ganda') {
            return;
        }

        foreach ($opsiList as $i => $opsi) {
            OpsiSoal::create([
                'soal_id'  => $soal->id,
                'konten'   => $opsi['konten'],
                'is_benar' => (bool) ($opsi['is_benar'] ?? false),
                'label'    => self::LABELS[$i] ?? null,
                'urutan'   => $i,
            ]);
        }
    }
}
