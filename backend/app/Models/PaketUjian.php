<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaketUjian extends Model
{
    protected $table = 'paket_ujian';

    protected $fillable = [
        'owner_id',
        'mata_kuliah_ref_id',
        'nama',
        'deskripsi',
        'durasi_menit',
        'pengaturan',
        'status',
    ];

    protected $casts = [
        'pengaturan' => 'array',
    ];

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function mataKuliahRef()
    {
        return $this->belongsTo(MataKuliahRef::class, 'mata_kuliah_ref_id');
    }

    public function soals()
    {
        return $this->belongsToMany(Soal::class, 'paket_ujian_soal', 'paket_ujian_id', 'soal_id')
            ->withPivot('urutan', 'bobot')
            ->withTimestamps();
    }

    public function sesiUjians()
    {
        return $this->hasMany(SesiUjian::class, 'paket_ujian_id');
    }
}
