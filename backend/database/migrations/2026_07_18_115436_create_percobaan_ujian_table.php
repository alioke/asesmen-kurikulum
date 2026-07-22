<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('percobaan_ujian', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sesi_ujian_id')->constrained('sesi_ujian')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('status')->default('berlangsung'); // berlangsung, disubmit, dinilai
            $table->timestamp('started_at')->useCurrent();
            $table->timestamp('submitted_at')->nullable();
            $table->decimal('total_skor', 8, 2)->nullable();
            $table->json('skor_per_sub_cpmk')->nullable(); // breakdown skor per Sub-CPMK
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('percobaan_ujian');
    }
};
