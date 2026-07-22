<?php

namespace App\Console\Commands;

use App\Services\RpsSyncService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('rps:sync-referensi')]
#[Description('Tarik data Mata Kuliah & Sub-CPMK terbaru dari RPS via keyed API')]
class SyncRpsReferensi extends Command
{
    public function handle(RpsSyncService $service)
    {
        $this->info('Menyinkronkan data dari RPS...');

        try {
            $result = $service->sync();
        } catch (\RuntimeException $e) {
            $this->error($e->getMessage());
            return self::FAILURE;
        }

        $this->info(
            "Selesai: {$result['jurusan']} jurusan, {$result['prodi']} prodi, "
            . "{$result['mata_kuliah']} mata kuliah, {$result['sub_cpmk']} sub-cpmk disinkronkan."
        );
        return self::SUCCESS;
    }
}
