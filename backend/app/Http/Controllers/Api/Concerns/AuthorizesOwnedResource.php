<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Otorisasi untuk resource yang punya `owner_id` + relasi `mataKuliahRef()`
 * (BankSoal, PaketUjian): admin & pemilik (dosen) boleh lihat+kelola;
 * kaprodi/kepala_jurusan hanya boleh LIHAT (read-only oversight) dalam
 * lingkup prodi/jurusan yang di-assign admin lewat Kelola Pengguna.
 */
trait AuthorizesOwnedResource
{
    /** Terapkan filter lingkup pandang user ke query (dipakai di index()). */
    protected function scopeVisible(Builder $query, User $user): Builder
    {
        if ($user->hasRole('admin')) {
            return $query;
        }
        if ($user->hasRole('kepala_jurusan')) {
            return $query->whereHas(
                'mataKuliahRef.prodiRef',
                fn ($q) => $q->where('jurusan_ref_id', $user->jurusan_ref_id)
            );
        }
        if ($user->hasRole('kaprodi')) {
            return $query->whereHas(
                'mataKuliahRef',
                fn ($q) => $q->where('prodi_ref_id', $user->prodi_ref_id)
            );
        }

        // dosen (default): hanya miliknya sendiri
        return $query->where('owner_id', $user->id);
    }

    protected function canView(User $user, Model $resource): bool
    {
        if ($user->hasRole('admin') || $resource->owner_id === $user->id) {
            return true;
        }
        if ($user->hasRole('kepala_jurusan')) {
            return $resource->mataKuliahRef?->prodiRef?->jurusan_ref_id === $user->jurusan_ref_id
                && $user->jurusan_ref_id !== null;
        }
        if ($user->hasRole('kaprodi')) {
            return $resource->mataKuliahRef?->prodi_ref_id === $user->prodi_ref_id
                && $user->prodi_ref_id !== null;
        }

        return false;
    }

    /** Hanya admin atau pemilik yang boleh membuat/mengubah/menghapus. */
    protected function canManage(User $user, Model $resource): bool
    {
        return $user->hasRole('admin') || $resource->owner_id === $user->id;
    }

    protected function authorizeView(User $user, Model $resource): void
    {
        abort_unless($this->canView($user, $resource), 403, 'Anda tidak punya akses ke resource ini.');
    }

    protected function authorizeManage(User $user, Model $resource): void
    {
        abort_unless($this->canManage($user, $resource), 403, 'Bukan milik Anda.');
    }
}
