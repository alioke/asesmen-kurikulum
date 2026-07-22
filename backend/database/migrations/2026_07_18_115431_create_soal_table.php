<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('soal', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bank_soal_id')->constrained('bank_soal')->cascadeOnDelete();
            $table->foreignId('sub_cpmk_ref_id')->nullable()->constrained('sub_cpmk_ref')->nullOnDelete();
            $table->string('tipe'); // pilihan_ganda, esai
            $table->longText('pertanyaan');
            $table->longText('pembahasan')->nullable();
            $table->string('tingkat_kesulitan')->default('sedang'); // mudah, sedang, sulit
            $table->longText('rubrik')->nullable(); // panduan penilaian untuk esai
            $table->string('sumber')->default('manual'); // manual, ai
            $table->string('status')->default('draft'); // draft, review, approved
            $table->unsignedInteger('urutan')->default(0);
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('soal');
    }
};
