<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Cache lokal Jurusan dari RPS (GET /api/public/jurusan) — dipakai untuk scoping role kepala_jurusan. */
    public function up(): void
    {
        Schema::create('jurusan_ref', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('rps_jurusan_id')->unique();
            $table->string('kode');
            $table->string('nama');
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jurusan_ref');
    }
};
