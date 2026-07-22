<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paket_ujian', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('mata_kuliah_ref_id')->constrained('mata_kuliah_ref')->cascadeOnDelete();
            $table->string('nama');
            $table->text('deskripsi')->nullable();
            $table->unsignedInteger('durasi_menit')->nullable(); // null = tanpa batas waktu
            $table->json('pengaturan')->nullable(); // acak soal, tampilkan pembahasan, dll
            $table->string('status')->default('draft'); // draft, aktif, selesai
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paket_ujian');
    }
};
