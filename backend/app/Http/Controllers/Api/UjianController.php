<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JawabanUjian;
use App\Models\PercobaanUjian;
use App\Models\SesiUjian;
use App\Models\Soal;
use App\Services\PercobaanScorer;
use Illuminate\Http\Request;

/**
 * Alur ujian sisi mahasiswa: masuk pakai kode akses, kerjakan (autosave per
 * soal), submit, lihat hasil.
 */
class UjianController extends Controller
{
    public function __construct(private PercobaanScorer $scorer)
    {
    }

    /**
     * POST /api/ujian/join
     * Body: { kode_akses }
     */
    public function join(Request $request)
    {
        $data = $request->validate(['kode_akses' => 'required|string']);

        $sesi = SesiUjian::with('paketUjian')
            ->where('kode_akses', strtoupper(trim($data['kode_akses'])))
            ->first();

        abort_unless($sesi, 404, 'Kode akses tidak ditemukan.');
        abort_unless($sesi->status === 'aktif', 422, 'Sesi ujian belum dibuka atau sudah ditutup dosen.');

        $now = now();
        if ($sesi->mulai_at && $now->lt($sesi->mulai_at)) {
            abort(422, 'Sesi ujian belum dimulai (' . $sesi->mulai_at->translatedFormat('d M Y H:i') . ').');
        }
        if ($sesi->selesai_at && $now->gt($sesi->selesai_at)) {
            abort(422, 'Sesi ujian sudah berakhir.');
        }

        $user = $request->user();
        $percobaan = PercobaanUjian::where('sesi_ujian_id', $sesi->id)->where('user_id', $user->id)->first();

        if ($percobaan && $percobaan->status !== 'berlangsung') {
            return response()->json([
                'message'      => 'Anda sudah pernah mengerjakan ujian ini.',
                'percobaan_id' => $percobaan->id,
                'selesai'      => true,
            ], 422);
        }

        if (!$percobaan) {
            $percobaan = PercobaanUjian::create([
                'sesi_ujian_id' => $sesi->id,
                'user_id'       => $user->id,
                'status'        => 'berlangsung',
                'started_at'    => $now,
            ]);
        }

        return response()->json(['percobaan_id' => $percobaan->id]);
    }

    /**
     * GET /api/ujian/percobaan/{percobaanUjian}
     * Detail soal (tanpa kunci jawaban) + jawaban tersimpan + sisa waktu.
     */
    public function show(Request $request, PercobaanUjian $percobaanUjian)
    {
        $this->authorizeOwn($request, $percobaanUjian);

        $percobaanUjian->load([
            'sesiUjian.paketUjian.mataKuliahRef',
            'sesiUjian.paketUjian.soals' => fn ($q) => $q->orderBy('paket_ujian_soal.urutan'),
            'sesiUjian.paketUjian.soals.opsis',
            'jawabans',
        ]);

        $paketUjian = $percobaanUjian->sesiUjian->paketUjian;
        $jawabanBySoalId = $percobaanUjian->jawabans->keyBy('soal_id');

        $soals = $paketUjian->soals->map(function (Soal $soal) use ($jawabanBySoalId) {
            return [
                'id'         => $soal->id,
                'tipe'       => $soal->tipe,
                'pertanyaan' => $soal->pertanyaan,
                'opsi'       => $soal->tipe === 'pilihan_ganda'
                    ? $soal->opsis->map(fn ($o) => ['id' => $o->id, 'konten' => $o->konten, 'label' => $o->label])->values()
                    : [],
                'jawaban'    => $jawabanBySoalId->get($soal->id)?->jawaban,
            ];
        });

        return response()->json([
            'id'                 => $percobaanUjian->id,
            'status'             => $percobaanUjian->status,
            'judul_sesi'         => $percobaanUjian->sesiUjian->judul,
            'mata_kuliah'        => $paketUjian->mataKuliahRef->nama,
            'durasi_menit'       => $paketUjian->durasi_menit,
            'sisa_detik'         => $this->sisaDetik($percobaanUjian, $paketUjian->durasi_menit),
            'soal'               => $soals,
        ]);
    }

    /**
     * PUT /api/ujian/percobaan/{percobaanUjian}/jawab/{soal}
     * Autosave satu jawaban. Body: { opsi_id } utk PG, { teks } utk esai.
     */
    public function jawab(Request $request, PercobaanUjian $percobaanUjian, Soal $soal)
    {
        $this->authorizeOwn($request, $percobaanUjian);
        abort_unless($percobaanUjian->status === 'berlangsung', 422, 'Ujian sudah tidak bisa diedit.');
        $this->abortIfExpired($percobaanUjian);

        if ($soal->tipe === 'pilihan_ganda') {
            $data = $request->validate(['opsi_id' => 'required|exists:opsi_soal,id']);
            $jawabanJson = ['opsi_id' => $data['opsi_id']];
        } else {
            $data = $request->validate(['teks' => 'nullable|string']);
            $jawabanJson = ['teks' => $data['teks'] ?? ''];
        }

        $jawaban = JawabanUjian::updateOrCreate(
            ['percobaan_ujian_id' => $percobaanUjian->id, 'soal_id' => $soal->id],
            ['jawaban' => $jawabanJson, 'is_benar' => null, 'skor' => null, 'ai_feedback' => null]
        );

        if ($soal->tipe === 'pilihan_ganda') {
            $jawaban->load('soal.opsis');
            $this->scorer->gradePilihanGanda($jawaban);
        }

        return response()->json(['message' => 'Tersimpan.']);
    }

    /**
     * POST /api/ujian/percobaan/{percobaanUjian}/submit
     */
    public function submit(Request $request, PercobaanUjian $percobaanUjian)
    {
        $this->authorizeOwn($request, $percobaanUjian);
        abort_unless($percobaanUjian->status === 'berlangsung', 422, 'Ujian sudah disubmit sebelumnya.');

        $percobaanUjian->update(['status' => 'disubmit', 'submitted_at' => now()]);
        $this->scorer->score($percobaanUjian);

        return response()->json([
            'message'    => 'Ujian berhasil disubmit.',
            'total_skor' => $percobaanUjian->fresh()->total_skor,
        ]);
    }

    /**
     * GET /api/ujian/percobaan/{percobaanUjian}/hasil
     */
    public function hasil(Request $request, PercobaanUjian $percobaanUjian)
    {
        $this->authorizeOwn($request, $percobaanUjian);
        abort_unless(in_array($percobaanUjian->status, ['disubmit', 'dinilai']), 422, 'Ujian belum disubmit.');

        $percobaanUjian->load([
            'sesiUjian.paketUjian.mataKuliahRef',
            'jawabans.soal.opsis',
            'jawabans.soal.subCpmkRef',
        ]);

        $review = $percobaanUjian->jawabans->map(function (JawabanUjian $j) {
            return [
                'soal_id'      => $j->soal_id,
                'tipe'         => $j->soal->tipe,
                'pertanyaan'   => $j->soal->pertanyaan,
                'jawaban'      => $j->jawaban,
                'is_benar'     => $j->is_benar,
                'skor'         => $j->skor,
                'ai_feedback'  => $j->ai_feedback,
                'pembahasan'   => $j->soal->pembahasan,
                'opsi'         => $j->soal->tipe === 'pilihan_ganda'
                    ? $j->soal->opsis->map(fn ($o) => ['id' => $o->id, 'konten' => $o->konten, 'label' => $o->label, 'is_benar' => $o->is_benar])->values()
                    : [],
                'sub_cpmk'     => $j->soal->subCpmkRef?->kode,
            ];
        });

        return response()->json([
            'id'                => $percobaanUjian->id,
            'judul_sesi'        => $percobaanUjian->sesiUjian->judul,
            'mata_kuliah'       => $percobaanUjian->sesiUjian->paketUjian->mataKuliahRef->nama,
            'total_skor'        => $percobaanUjian->total_skor,
            'skor_per_sub_cpmk' => $percobaanUjian->skor_per_sub_cpmk,
            'review'            => $review,
        ]);
    }

    /**
     * GET /api/ujian/riwayat
     */
    public function riwayat(Request $request)
    {
        return response()->json(
            PercobaanUjian::where('user_id', $request->user()->id)
                ->with('sesiUjian.paketUjian.mataKuliahRef')
                ->orderByDesc('id')
                ->get()
        );
    }

    private function authorizeOwn(Request $request, PercobaanUjian $percobaanUjian): void
    {
        abort_unless($percobaanUjian->user_id === $request->user()->id, 403, 'Bukan percobaan ujian Anda.');
    }

    private function sisaDetik(PercobaanUjian $percobaanUjian, ?int $durasiMenit): ?int
    {
        if (!$durasiMenit) {
            return null;
        }
        $deadline = $percobaanUjian->started_at->copy()->addMinutes($durasiMenit);

        return max(0, (int) now()->diffInSeconds($deadline, false));
    }

    private function abortIfExpired(PercobaanUjian $percobaanUjian): void
    {
        $durasiMenit = $percobaanUjian->sesiUjian->paketUjian->durasi_menit;
        if (!$durasiMenit) {
            return;
        }
        $deadline = $percobaanUjian->started_at->copy()->addMinutes($durasiMenit);
        abort_if(now()->gt($deadline), 422, 'Waktu ujian sudah habis. Silakan submit.');
    }
}
