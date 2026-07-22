<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mata_kuliah_ref', function (Blueprint $table) {
            $table->foreignId('prodi_ref_id')->nullable()->after('rps_mata_kuliah_id')
                ->constrained('prodi_ref')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('mata_kuliah_ref', function (Blueprint $table) {
            $table->dropConstrainedForeignId('prodi_ref_id');
        });
    }
};
