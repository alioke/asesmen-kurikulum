<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('nip')->nullable()->unique()->after('nrp');
            $table->foreignId('prodi_ref_id')->nullable()->after('nip')
                ->constrained('prodi_ref')->nullOnDelete();
            $table->foreignId('jurusan_ref_id')->nullable()->after('prodi_ref_id')
                ->constrained('jurusan_ref')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('prodi_ref_id');
            $table->dropConstrainedForeignId('jurusan_ref_id');
            $table->dropColumn('nip');
        });
    }
};
