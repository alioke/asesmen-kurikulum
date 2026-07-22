<?php

use App\Http\Controllers\Api\AiSoalController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BankSoalController;
use App\Http\Controllers\Api\PaketUjianController;
use App\Http\Controllers\Api\ReferensiController;
use App\Http\Controllers\Api\SesiUjianController;
use App\Http\Controllers\Api\SoalController;
use App\Http\Controllers\Api\UjianController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login']);
    Route::post('cas',   [AuthController::class, 'casLogin']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('auth/me',      [AuthController::class, 'me']);

    // Data referensi — semua role login boleh baca (dipakai untuk filter & tagging)
    Route::get('referensi/mata-kuliah', [ReferensiController::class, 'index']);
    Route::get('referensi/mata-kuliah/{mataKuliahRef}/sub-cpmk', [ReferensiController::class, 'subCpmk']);
    Route::get('referensi/prodi',           [ReferensiController::class, 'prodi']);
    Route::get('referensi/jurusan',         [ReferensiController::class, 'jurusan']);
    Route::get('referensi/kurikulum-list',  [ReferensiController::class, 'kurikulumList']);

    Route::post('admin/sync-rps', [ReferensiController::class, 'sync'])->middleware('role:admin');

    Route::middleware('role:admin')->group(function () {
        Route::get('admin/users',      [UserController::class, 'index']);
        Route::put('admin/users/{user}', [UserController::class, 'update']);
    });

    // Bank soal — baca: admin/dosen/kaprodi/kepala_jurusan (oversight read-only utk 2 terakhir)
    Route::middleware('role:admin|dosen|kaprodi|kepala_jurusan')->group(function () {
        Route::get('bank-soal', [BankSoalController::class, 'index']);
        Route::get('bank-soal/{bankSoal}', [BankSoalController::class, 'show']);
        Route::get('bank-soal/{bankSoal}/soal', [SoalController::class, 'index']);
        Route::get('bank-soal/{bankSoal}/soal/{soal}', [SoalController::class, 'show']);

        Route::get('paket-ujian', [PaketUjianController::class, 'index']);
        Route::get('paket-ujian/{paketUjian}', [PaketUjianController::class, 'show']);
        Route::get('sesi-ujian', [SesiUjianController::class, 'index']);
        Route::get('sesi-ujian/{sesiUjian}', [SesiUjianController::class, 'show']);
        Route::get('sesi-ujian/{sesiUjian}/percobaan', [SesiUjianController::class, 'percobaan']);
    });

    // Bank soal & Paket Ujian — tulis: hanya admin & dosen (kepemilikan ditegakkan di controller)
    Route::middleware('role:admin|dosen')->group(function () {
        Route::post('bank-soal', [BankSoalController::class, 'store']);
        Route::put('bank-soal/{bankSoal}', [BankSoalController::class, 'update']);
        Route::delete('bank-soal/{bankSoal}', [BankSoalController::class, 'destroy']);

        Route::post('bank-soal/{bankSoal}/soal', [SoalController::class, 'store']);
        Route::put('bank-soal/{bankSoal}/soal/{soal}', [SoalController::class, 'update']);
        Route::delete('bank-soal/{bankSoal}/soal/{soal}', [SoalController::class, 'destroy']);

        Route::post('bank-soal/{bankSoal}/soal/ai-generate', [AiSoalController::class, 'generate']);
        Route::post('bank-soal/{bankSoal}/soal/ai-save', [AiSoalController::class, 'save']);

        Route::post('paket-ujian', [PaketUjianController::class, 'store']);
        Route::put('paket-ujian/{paketUjian}', [PaketUjianController::class, 'update']);
        Route::delete('paket-ujian/{paketUjian}', [PaketUjianController::class, 'destroy']);
        Route::post('paket-ujian/{paketUjian}/soal', [PaketUjianController::class, 'addSoal']);
        Route::put('paket-ujian/{paketUjian}/soal/{soal}', [PaketUjianController::class, 'updateSoal']);
        Route::delete('paket-ujian/{paketUjian}/soal/{soal}', [PaketUjianController::class, 'removeSoal']);

        Route::post('sesi-ujian', [SesiUjianController::class, 'store']);
        Route::put('sesi-ujian/{sesiUjian}', [SesiUjianController::class, 'update']);
        Route::delete('sesi-ujian/{sesiUjian}', [SesiUjianController::class, 'destroy']);
    });

    // Ujian — mahasiswa mengerjakan
    Route::prefix('ujian')->middleware('role:mahasiswa')->group(function () {
        Route::post('join', [UjianController::class, 'join']);
        Route::get('riwayat', [UjianController::class, 'riwayat']);
        Route::get('percobaan/{percobaanUjian}', [UjianController::class, 'show']);
        Route::put('percobaan/{percobaanUjian}/jawab/{soal}', [UjianController::class, 'jawab']);
        Route::post('percobaan/{percobaanUjian}/submit', [UjianController::class, 'submit']);
        Route::get('percobaan/{percobaanUjian}/hasil', [UjianController::class, 'hasil']);
    });
});
