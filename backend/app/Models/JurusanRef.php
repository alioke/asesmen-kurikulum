<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JurusanRef extends Model
{
    protected $table = 'jurusan_ref';

    protected $fillable = [
        'rps_jurusan_id',
        'kode',
        'nama',
        'synced_at',
    ];

    protected $casts = [
        'synced_at' => 'datetime',
    ];

    public function prodiRefs()
    {
        return $this->hasMany(ProdiRef::class, 'jurusan_ref_id');
    }
}
