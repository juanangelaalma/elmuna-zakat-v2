<?php

namespace App\Utils;

use App\Models\ZakatPreRegistration;
use Illuminate\Support\Str;

class PreRegistrationCodeGenerator
{
    private const PREFIX = 'REG-1448-';
    private const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    public function generateCode(): string
    {
        $alphabetLength = strlen(self::ALPHABET);

        do {
            $suffix = '';
            for ($i = 0; $i < 6; $i++) {
                $suffix .= self::ALPHABET[random_int(0, $alphabetLength - 1)];
            }
            $code = self::PREFIX . $suffix;
        } while (ZakatPreRegistration::where('registration_code', $code)->exists());

        return $code;
    }

    public function generateAccessToken(): string
    {
        do {
            $token = Str::random(48);
        } while (ZakatPreRegistration::where('access_token', $token)->exists());

        return $token;
    }

    /**
     * Extract a normalized registration code from raw input, QR URL, or prefixed payload.
     */
    public function extractCode(string $input): string
    {
        $trimmed = trim($input);

        if (preg_match('/REG-\d{4}-[A-Z0-9]{4,10}/i', $trimmed, $matches)) {
            return strtoupper($matches[0]);
        }

        return strtoupper($trimmed);
    }
}
