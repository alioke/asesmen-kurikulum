<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JawabanUjian extends Model
{
    protected $table = 'jawaban_ujian';

    protected $fillable = [
        'percobaan_ujian_id',
        'soal_id',
        'jawaban',
        'is_benar',
        'skor',
        'ai_feedback',
        'waktu_detik',
    ];

    protected $casts = [
        'jawaban'  => 'array',
        'is_benar' => 'boolean',
    ];

    public function percobaanUjian()
    {
        return $this->belongsTo(PercobaanUjian::class, 'percobaan_ujian_id');
    }

    public function soal()
    {
        return $this->belongsTo(Soal::class, 'soal_id');
    }
}
