<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;

class AuthController extends Controller
{
    /**
     * Login dosen/admin pengelola bank soal (email + password).
     * POST /api/auth/login
     */
    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['Akun Anda telah dinonaktifkan. Hubungi administrator.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user'         => $user->load('roles'),
            'access_token' => $token,
            'token_type'   => 'Bearer',
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logout berhasil.']);
    }

    public function me(Request $request)
    {
        return response()->json($request->user()->load('roles'));
    }

    /**
     * CAS login terpadu untuk mahasiswa MAUPUN staf (dosen/kaprodi/kepala_jurusan/admin).
     * Auto-detect dari atribut CAS: cas:NRP hadir → mahasiswa, kalau tidak → staf.
     * Auto-create akun pada login pertama — mahasiswa dapat role 'mahasiswa',
     * staf dapat role 'dosen' (paling minim; admin menaikkan ke kaprodi/kepala_jurusan/
     * admin + assign prodi/jurusan lewat halaman Kelola Pengguna).
     *
     * Beda dengan RPS/backend AuthController::casLogin: di RPS staf HARUS sudah
     * terdaftar (disinkron dari SIA), di sini staf auto-create karena aplikasi ini
     * tidak punya roster dosen resmi.
     *
     * POST /api/auth/cas
     * Body: { ticket: string, service: string }
     */
    public function casLogin(Request $request)
    {
        $request->validate([
            'ticket'  => 'required|string',
            'service' => 'required|string',
        ]);

        $casUrl  = rtrim(config('services.cas.url'), '/');
        $ticket  = $request->ticket;
        $service = $request->service;

        $response = Http::timeout(10)->get("{$casUrl}/serviceValidate", [
            'ticket'  => $ticket,
            'service' => $service,
        ]);

        if ($response->failed()) {
            return response()->json(['message' => 'Tidak dapat menghubungi server SSO.'], 502);
        }

        $xml = simplexml_load_string($response->body());
        if ($xml === false) {
            return response()->json(['message' => 'Respons CAS tidak valid.'], 502);
        }

        $xml->registerXPathNamespace('cas', 'http://www.yale.edu/tp/cas');

        $failure = $xml->xpath('//cas:authenticationFailure');
        if (!empty($failure)) {
            return response()->json(['message' => 'Ticket CAS tidak valid atau sudah kadaluarsa.'], 401);
        }

        $usernameNodes = $xml->xpath('//cas:user');
        if (empty($usernameNodes)) {
            return response()->json(['message' => 'Username tidak ditemukan di respons CAS.'], 502);
        }

        $casUsername = trim((string) $usernameNodes[0]);
        $nrpNodes    = $xml->xpath('//cas:NRP');
        $nipNodes    = $xml->xpath('//cas:NIP');
        $nrp         = !empty($nrpNodes) ? trim((string) $nrpNodes[0]) : null;
        $nip         = !empty($nipNodes) ? trim((string) $nipNodes[0]) : null;
        $nameNodes   = $xml->xpath('//cas:Name');
        $name        = !empty($nameNodes) ? trim((string) $nameNodes[0]) : $casUsername;

        $isMahasiswa = !empty($nrp);

        if ($isMahasiswa) {
            $email = str_contains($casUsername, '@') ? $casUsername : $casUsername . '@student.pens.ac.id';
            Role::firstOrCreate(['name' => 'mahasiswa', 'guard_name' => 'web']);

            $user = User::with('roles')->where('nrp', $nrp)->first();

            if (!$user) {
                $user = User::create([
                    'name'     => $name ?: $nrp,
                    'email'    => $email,
                    'nrp'      => $nrp,
                    'password' => Hash::make(Str::random(32)), // unusable; SSO-only
                ]);
                $user->assignRole('mahasiswa');
                $user->load('roles');
            } elseif (!$user->hasRole('mahasiswa')) {
                return response()->json([
                    'message' => 'Akun ini terdaftar sebagai staf. Gunakan login SSO yang sama.',
                ], 403);
            }
        } else {
            // Staf: identitas via NIP kalau ada, fallback ke username CAS.
            $identifier = $nip ?: $casUsername;
            $email      = str_contains($casUsername, '@') ? $casUsername : $casUsername . '@pens.ac.id';

            $user = User::with('roles')->where('nip', $identifier)->orWhere('email', $email)->first();

            if (!$user) {
                Role::firstOrCreate(['name' => 'dosen', 'guard_name' => 'web']);

                $user = User::create([
                    'name'     => $name ?: $identifier,
                    'email'    => $email,
                    'nip'      => $identifier,
                    'password' => Hash::make(Str::random(32)), // unusable; SSO-only
                ]);
                $user->assignRole('dosen');
                $user->load('roles');
            } elseif ($user->hasRole('mahasiswa')) {
                return response()->json([
                    'message' => 'Akun ini terdaftar sebagai mahasiswa. Gunakan login SSO yang sama.',
                ], 403);
            }
        }

        if (!$user->is_active) {
            return response()->json(['message' => 'Akun Anda telah dinonaktifkan. Hubungi administrator.'], 403);
        }

        $token = $user->createToken('cas_token')->plainTextToken;

        return response()->json([
            'user'         => $user,
            'access_token' => $token,
            'token_type'   => 'Bearer',
        ]);
    }
}
