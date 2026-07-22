<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BankSoal extends Model
{
    protected $table = 'bank_soal';

    protected $fillable = [
        'owner_id',
        'mata_kuliah_ref_id',
        'nama',
        'deskripsi',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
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
        return $this->hasMany(Soal::class, 'bank_soal_id');
    }
}
