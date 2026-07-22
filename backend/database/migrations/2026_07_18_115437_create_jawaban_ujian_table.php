<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jawaban_ujian', function (Blueprint $table) {
            $table->id();
            $table->foreignId('percobaan_ujian_id')->constrained('percobaan_ujian')->cascadeOnDelete();
            $table->foreignId('soal_id')->constrained('soal')->cascadeOnDelete();
            $table->json('jawaban')->nullable(); // opsi_soal id(s) atau teks esai
            $table->boolean('is_benar')->nullable(); // null untuk esai yang belum dinilai
            $table->decimal('skor', 8, 2)->nullable();
            $table->unsignedInteger('waktu_detik')->nullable();
            $table->timestamps();
            $table->unique(['percobaan_ujian_id', 'soal_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jawaban_ujian');
    }
};
