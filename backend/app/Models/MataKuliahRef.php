<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MataKuliahRef extends Model
{
    protected $table = 'mata_kuliah_ref';

    protected $fillable = [
        'rps_mata_kuliah_id',
        'prodi_ref_id',
        'kode',
        'nama',
        'prodi_nama',
        'kurikulum_nama',
        'semester',
        'synced_at',
    ];

    protected $casts = [
        'synced_at' => 'datetime',
    ];

    public function prodiRef()
    {
        return $this->belongsTo(ProdiRef::class, 'prodi_ref_id');
    }

    public function subCpmks()
    {
        return $this->hasMany(SubCpmkRef::class, 'mata_kuliah_ref_id');
    }

    public function bankSoals()
    {
        return $this->hasMany(BankSoal::class, 'mata_kuliah_ref_id');
    }

    public function paketUjians()
    {
        return $this->hasMany(PaketUjian::class, 'mata_kuliah_ref_id');
    }
}
