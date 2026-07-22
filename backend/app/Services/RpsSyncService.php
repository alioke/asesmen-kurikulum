<?php

namespace App\Services;

use App\Models\JurusanRef;
use App\Models\MataKuliahRef;
use App\Models\ProdiRef;
use App\Models\SubCpmkRef;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Menarik data Jurusan, Prodi, Mata Kuliah & Sub-CPMK dari RPS via keyed API
 * (X-RPS-Key) dan meng-upsert-nya ke cache lokal. Total 4 HTTP call apa pun
 * jumlah MK-nya (tidak N+1) — lihat komentar di masing-masing langkah.
 */
class RpsSyncService
{
    private string $baseUrl;
    private string $key;

    /** @return array{jurusan: int, prodi: int, mata_kuliah: int, sub_cpmk: int} jumlah baris yang di-upsert */
    public function sync(): array
    {
        $this->baseUrl = rtrim((string) config('services.rps.url'), '/');
        $this->key     = (string) config('services.rps.key');

        if ($this->baseUrl === '' || $this->key === '') {
            throw new \RuntimeException('RPS_API_URL / RPS_API_KEY belum dikonfigurasi.');
        }

        $now = now();

        [$jurusanCount, $jurusanIdByRpsId] = $this->syncJurusan($now);
        [$prodiCount, $prodiIdByRpsId]     = $this->syncProdi($now, $jurusanIdByRpsId);
        [$mkCount, $mkIdByRpsId]           = $this->syncMataKuliah($now, $prodiIdByRpsId);
        $subCount                          = $this->syncSubCpmk($now, $mkIdByRpsId);

        return [
            'jurusan'     => $jurusanCount,
            'prodi'       => $prodiCount,
            'mata_kuliah' => $mkCount,
            'sub_cpmk'    => $subCount,
        ];
    }

    private function get(string $path)
    {
        $response = Http::withHeaders(['X-RPS-Key' => $this->key])
            ->timeout(30)
            ->get("{$this->baseUrl}{$path}");

        if ($response->failed()) {
            Log::error("Sync RPS gagal ({$path})", ['status' => $response->status()]);
            throw new \RuntimeException("Gagal mengambil data dari RPS ({$path}, HTTP {$response->status()}).");
        }

        return $response->json();
    }

    /** @return array{0: int, 1: array<int,int>} [jumlah, map rps_jurusan_id => jurusan_ref.id] */
    private function syncJurusan($now): array
    {
        $count = 0;
        $map   = [];

        foreach ($this->get('/api/public/jurusan') as $row) {
            $jurusan = JurusanRef::updateOrCreate(
                ['rps_jurusan_id' => $row['id']],
                ['kode' => $row['kode'], 'nama' => $row['nama'], 'synced_at' => $now]
            );
            $count++;
            $map[$row['id']] = $jurusan->id;
        }

        return [$count, $map];
    }

    /** @return array{0: int, 1: array<int,int>} [jumlah, map rps_prodi_id => prodi_ref.id] */
    private function syncProdi($now, array $jurusanIdByRpsId): array
    {
        $count = 0;
        $map   = [];

        foreach ($this->get('/api/public/prodi') as $row) {
            $prodi = ProdiRef::updateOrCreate(
                ['rps_prodi_id' => $row['id']],
                [
                    'kode'           => $row['kode'],
                    'nama'           => $row['nama'],
                    'jenjang'        => $row['jenjang'] ?? null,
                    'jurusan_ref_id' => $jurusanIdByRpsId[$row['jurusan_id']] ?? null,
                    'synced_at'      => $now,
                ]
            );
            $count++;
            $map[$row['id']] = $prodi->id;
        }

        return [$count, $map];
    }

    /** @return array{0: int, 1: array<int,int>} [jumlah, map rps_mata_kuliah_id => mata_kuliah_ref.id] */
    private function syncMataKuliah($now, array $prodiIdByRpsId): array
    {
        $count = 0;
        $map   = [];

        foreach ($this->get('/api/public/mata-kuliah') as $row) {
            $mk = MataKuliahRef::updateOrCreate(
                ['rps_mata_kuliah_id' => $row['id']],
                [
                    'prodi_ref_id'   => $prodiIdByRpsId[$row['prodi']['id'] ?? null] ?? null,
                    'kode'           => $row['kode'],
                    'nama'           => $row['nama'],
                    'prodi_nama'     => $row['prodi']['nama'] ?? null,
                    'kurikulum_nama' => $row['kurikulum']['nama'] ?? null,
                    'semester'       => $row['semester'] ?? null,
                    'synced_at'      => $now,
                ]
            );
            $count++;
            $map[$row['id']] = $mk->id;
        }

        return [$count, $map];
    }

    private function syncSubCpmk($now, array $mkIdByRpsId): int
    {
        $count = 0;

        foreach ($this->get('/api/public/sub-cpmk') as $sub) {
            $mataKuliahRefId = $mkIdByRpsId[$sub['mata_kuliah_id']] ?? null;
            if (!$mataKuliahRefId) {
                continue;
            }

            SubCpmkRef::updateOrCreate(
                ['rps_sub_cpmk_id' => $sub['id']],
                [
                    'mata_kuliah_ref_id' => $mataKuliahRefId,
                    'rps_cpmk_id'        => $sub['cpmk_id'] ?? null,
                    'cpmk_kode'          => $sub['cpmk_kode'] ?? null,
                    'kode'               => $sub['kode'],
                    'deskripsi'          => $sub['deskripsi'],
                    'bobot_penilaian'    => $sub['bobot_penilaian'] ?? null,
                    'synced_at'          => $now,
                ]
            );
            $count++;
        }

        return $count;
    }
}
