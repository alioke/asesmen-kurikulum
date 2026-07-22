<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HasilAsesmen extends Model
{
    protected $table = 'hasil_asesmen';

    protected $fillable = [
        'nrp',
        'sub_cpmk_ref_id',
        'sesi_ujian_id',
        'skor',
        'computed_at',
    ];

    protected $casts = [
        'computed_at' => 'datetime',
    ];

    public function subCpmkRef()
    {
        return $this->belongsTo(SubCpmkRef::class, 'sub_cpmk_ref_id');
    }

    public function sesiUjian()
    {
        return $this->belongsTo(SesiUjian::class, 'sesi_ujian_id');
    }
}
