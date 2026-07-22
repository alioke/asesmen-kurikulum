<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Soal extends Model
{
    protected $table = 'soal';

    protected $fillable = [
        'bank_soal_id',
        'sub_cpmk_ref_id',
        'tipe',
        'pertanyaan',
        'pembahasan',
        'tingkat_kesulitan',
        'rubrik',
        'sumber',
        'status',
        'urutan',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function bankSoal()
    {
        return $this->belongsTo(BankSoal::class, 'bank_soal_id');
    }

    public function subCpmkRef()
    {
        return $this->belongsTo(SubCpmkRef::class, 'sub_cpmk_ref_id');
    }

    public function opsis()
    {
        return $this->hasMany(OpsiSoal::class, 'soal_id')->orderBy('urutan');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
