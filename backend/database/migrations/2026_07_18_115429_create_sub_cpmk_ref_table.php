<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Cache lokal Sub-CPMK dari RPS ber-status 'final' (GET /api/public/mata-kuliah/{id}/sub-cpmk).
     * Ini taksonomi yang dipakai untuk menandai setiap butir soal di `soal.sub_cpmk_ref_id`.
     */
    public function up(): void
    {
        Schema::create('sub_cpmk_ref', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mata_kuliah_ref_id')->constrained('mata_kuliah_ref')->cascadeOnDelete();
            $table->unsignedBigInteger('rps_sub_cpmk_id')->unique();
            $table->unsignedBigInteger('rps_cpmk_id')->nullable();
            $table->string('cpmk_kode')->nullable();
            $table->string('kode');
            $table->text('deskripsi');
            $table->unsignedTinyInteger('bobot_penilaian')->nullable();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sub_cpmk_ref');
    }
};
