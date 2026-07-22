<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Agregasi skor per mahasiswa per Sub-CPMK. Ini tabel yang nantinya akan
     * dibaca RPS lewat endpoint publik (Fase 4), dicocokkan berdasarkan NRP.
     */
    public function up(): void
    {
        Schema::create('hasil_asesmen', function (Blueprint $table) {
            $table->id();
            $table->string('nrp');
            $table->foreignId('sub_cpmk_ref_id')->constrained('sub_cpmk_ref')->cascadeOnDelete();
            $table->foreignId('sesi_ujian_id')->nullable()->constrained('sesi_ujian')->nullOnDelete();
            $table->decimal('skor', 8, 2);
            $table->timestamp('computed_at')->nullable();
            $table->timestamps();
            $table->index(['nrp', 'sub_cpmk_ref_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hasil_asesmen');
    }
};
