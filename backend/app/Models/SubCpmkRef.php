<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubCpmkRef extends Model
{
    protected $table = 'sub_cpmk_ref';

    protected $fillable = [
        'mata_kuliah_ref_id',
        'rps_sub_cpmk_id',
        'rps_cpmk_id',
        'cpmk_kode',
        'kode',
        'deskripsi',
        'bobot_penilaian',
        'synced_at',
    ];

    protected $casts = [
        'synced_at' => 'datetime',
    ];

    public function mataKuliahRef()
    {
        return $this->belongsTo(MataKuliahRef::class, 'mata_kuliah_ref_id');
    }

    public function soals()
    {
        return $this->hasMany(Soal::class, 'sub_cpmk_ref_id');
    }
}
