<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PercobaanUjian extends Model
{
    protected $table = 'percobaan_ujian';

    protected $fillable = [
        'sesi_ujian_id',
        'user_id',
        'status',
        'started_at',
        'submitted_at',
        'total_skor',
        'skor_per_sub_cpmk',
    ];

    protected $casts = [
        'started_at'        => 'datetime',
        'submitted_at'      => 'datetime',
        'skor_per_sub_cpmk' => 'array',
    ];

    public function sesiUjian()
    {
        return $this->belongsTo(SesiUjian::class, 'sesi_ujian_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function jawabans()
    {
        return $this->hasMany(JawabanUjian::class, 'percobaan_ujian_id');
    }
}
