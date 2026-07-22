<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SesiUjian extends Model
{
    protected $table = 'sesi_ujian';

    protected $fillable = [
        'paket_ujian_id',
        'created_by',
        'kode_akses',
        'judul',
        'status',
        'mulai_at',
        'selesai_at',
    ];

    protected $casts = [
        'mulai_at'   => 'datetime',
        'selesai_at' => 'datetime',
    ];

    public function paketUjian()
    {
        return $this->belongsTo(PaketUjian::class, 'paket_ujian_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function percobaanUjians()
    {
        return $this->hasMany(PercobaanUjian::class, 'sesi_ujian_id');
    }
}
