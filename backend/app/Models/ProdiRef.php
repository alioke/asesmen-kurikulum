<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProdiRef extends Model
{
    protected $table = 'prodi_ref';

    protected $fillable = [
        'rps_prodi_id',
        'kode',
        'nama',
        'jenjang',
        'jurusan_ref_id',
        'synced_at',
    ];

    protected $casts = [
        'synced_at' => 'datetime',
    ];

    public function jurusanRef()
    {
        return $this->belongsTo(JurusanRef::class, 'jurusan_ref_id');
    }

    public function mataKuliahRefs()
    {
        return $this->hasMany(MataKuliahRef::class, 'prodi_ref_id');
    }
}
