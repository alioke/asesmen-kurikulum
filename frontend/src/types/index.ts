export type RoleName = 'admin' | 'dosen' | 'kaprodi' | 'kepala_jurusan' | 'mahasiswa'

export interface JurusanRef {
  id: number
  rps_jurusan_id: number
  kode: string
  nama: string
}

export interface ProdiRef {
  id: number
  rps_prodi_id: number
  kode: string
  nama: string
  jenjang: string | null
  jurusan_ref_id: number | null
  jurusan_ref?: JurusanRef | null
}

export interface User {
  id: number
  name: string
  email: string
  nrp?: string | null
  nip?: string | null
  prodi_ref_id?: number | null
  jurusan_ref_id?: number | null
  is_active?: boolean
  roles: { name: RoleName }[]
  prodi_ref?: ProdiRef | null
  jurusan_ref?: JurusanRef | null
}

export interface MataKuliahRef {
  id: number
  rps_mata_kuliah_id: number
  prodi_ref_id: number | null
  kode: string
  nama: string
  prodi_nama: string | null
  kurikulum_nama: string | null
  semester: number | null
  synced_at: string | null
  sub_cpmks_count: number
  prodi_ref?: ProdiRef | null
}

export interface SubCpmkRef {
  id: number
  mata_kuliah_ref_id: number
  kode: string
  deskripsi: string
  bobot_penilaian: number | null
  cpmk_kode: string | null
}

export interface BankSoalOwner {
  id: number
  name: string
}

export interface BankSoal {
  id: number
  owner_id: number
  mata_kuliah_ref_id: number
  nama: string
  deskripsi: string | null
  is_active: boolean
  mata_kuliah_ref?: MataKuliahRef
  owner?: BankSoalOwner
  soals_count?: number
}

export type TipeSoal = 'pilihan_ganda' | 'esai'
export type TingkatKesulitan = 'mudah' | 'sedang' | 'sulit'

export interface OpsiSoal {
  id?: number
  konten: string
  is_benar: boolean
  label?: string | null
}

export interface Soal {
  id: number
  bank_soal_id: number
  sub_cpmk_ref_id: number | null
  tipe: TipeSoal
  pertanyaan: string
  pembahasan: string | null
  tingkat_kesulitan: TingkatKesulitan
  rubrik: string | null
  sumber: 'manual' | 'ai'
  sub_cpmk_ref?: SubCpmkRef | null
  opsis?: OpsiSoal[]
}

export interface SoalInPaket extends Soal {
  pivot: { urutan: number; bobot: string }
}

export interface PaketUjian {
  id: number
  owner_id: number
  mata_kuliah_ref_id: number
  nama: string
  deskripsi: string | null
  durasi_menit: number | null
  status: 'draft' | 'aktif' | 'selesai'
  mata_kuliah_ref?: MataKuliahRef
  owner?: BankSoalOwner
  soals_count?: number
  soals?: SoalInPaket[]
}

export type StatusSesiUjian = 'pending' | 'aktif' | 'selesai' | 'dibatalkan'

export interface SesiUjian {
  id: number
  paket_ujian_id: number
  kode_akses: string
  judul: string
  status: StatusSesiUjian
  mulai_at: string | null
  selesai_at: string | null
  paket_ujian?: PaketUjian
  creator?: BankSoalOwner
  percobaan_ujians_count?: number
}

export type StatusPercobaan = 'berlangsung' | 'disubmit' | 'dinilai'

export interface PercobaanUjian {
  id: number
  sesi_ujian_id: number
  user_id: number
  status: StatusPercobaan
  started_at: string
  submitted_at: string | null
  total_skor: string | null
  skor_per_sub_cpmk: Record<string, number> | null
  user?: { id: number; name: string; nrp: string | null }
  sesi_ujian?: SesiUjian
}

export interface SoalUjian {
  id: number
  tipe: TipeSoal
  pertanyaan: string
  opsi: { id: number; konten: string; label: string | null }[]
  jawaban: { opsi_id?: number; teks?: string } | null
}

export interface PercobaanDetail {
  id: number
  status: StatusPercobaan
  judul_sesi: string
  mata_kuliah: string
  durasi_menit: number | null
  sisa_detik: number | null
  soal: SoalUjian[]
}

export interface HasilUjianReviewItem {
  soal_id: number
  tipe: TipeSoal
  pertanyaan: string
  jawaban: { opsi_id?: number; teks?: string } | null
  is_benar: boolean | null
  skor: string | null
  ai_feedback: string | null
  pembahasan: string | null
  opsi: { id: number; konten: string; label: string | null; is_benar: boolean }[]
  sub_cpmk: string | null
}

export interface HasilUjian {
  id: number
  judul_sesi: string
  mata_kuliah: string
  total_skor: string | null
  skor_per_sub_cpmk: Record<string, number> | null
  review: HasilUjianReviewItem[]
}
