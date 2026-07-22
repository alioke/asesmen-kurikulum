<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Cache lokal Mata Kuliah dari RPS (ditarik via GET /api/public/mata-kuliah).
     * rps_mata_kuliah_id bukan FK sungguhan ke DB RPS — hanya id referensi yang
     * disegarkan berkala lewat `php artisan rps:sync-referensi`.
     */
    public function up(): void
    {
        Schema::create('mata_kuliah_ref', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rps_mata_kuliah_id')->unique();
            $table->string('kode');
            $table->string('nama');
            $table->string('prodi_nama')->nullable();
            $table->string('kurikulum_nama')->nullable();
            $table->unsignedTinyInteger('semester')->nullable();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mata_kuliah_ref');
    }
};
