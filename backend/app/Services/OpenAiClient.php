<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Wrapper tipis untuk chat completion OpenAI, dipakai bersama oleh
 * AiSoalController (generate soal) dan PercobaanScorer (nilai esai).
 */
class OpenAiClient
{
    /**
     * @param array<int, array{role: string, content: string}> $messages
     * @return string|JsonResponse String konten jika sukses, JsonResponse (error) jika gagal.
     */
    public function chat(array $messages, int $timeout = 60, float $temperature = 0.5): string|JsonResponse
    {
        set_time_limit($timeout + 30);

        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . config('services.openai.key'),
            ])->timeout($timeout)->post('https://api.openai.com/v1/chat/completions', [
                'model'       => config('services.openai.model', 'gpt-4.1-mini'),
                'temperature' => $temperature,
                'messages'    => $messages,
            ]);
        } catch (ConnectionException $e) {
            Log::error('OpenAI connection failed', ['error' => $e->getMessage()]);
            return response()->json([
                'message' => 'Gagal menghubungi API OpenAI. Periksa koneksi server atau coba lagi.',
                'code'    => 'openai_unreachable',
            ], 503);
        }

        if ($response->failed()) {
            return response()->json([
                'message' => 'OpenAI mengembalikan error: ' . $response->status(),
                'code'    => 'openai_error',
            ], 502);
        }

        return $response->json('choices.0.message.content', '');
    }

    /** Bersihkan markdown code-fence yang kadang disertakan model walau sudah diminta JSON polos. */
    public static function stripMarkdownFence(string $text): string
    {
        $text = preg_replace('/^```[\w]*\n?/m', '', $text);
        $text = preg_replace('/```$/m', '', $text);

        return trim($text);
    }
}
