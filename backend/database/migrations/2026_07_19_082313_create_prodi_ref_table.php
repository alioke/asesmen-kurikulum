<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Cache lokal Prodi dari RPS (GET /api/public/prodi) — dipakai untuk scoping role kaprodi & filter Dashboard/Bank Soal. */
    public function up(): void
    {
        Schema::create('prodi_ref', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rps_prodi_id')->unique();
            $table->string('kode');
            $table->string('nama');
            $table->string('jenjang')->nullable();
            $table->foreignId('jurusan_ref_id')->nullable()->constrained('jurusan_ref')->nullOnDelete();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prodi_ref');
    }
};
