<?php

namespace App\Constants;

final class PreRegistrationStatus
{
    public const PENDING = 'pending';
    public const VERIFIED = 'verified';
    public const CONVERTED = 'converted';
    public const CANCELLED = 'cancelled';

    /**
     * @return array<int, string>
     */
    public static function all(): array
    {
        return [
            self::PENDING,
            self::VERIFIED,
            self::CONVERTED,
            self::CANCELLED,
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function labels(): array
    {
        return [
            self::PENDING => 'Menunggu Kedatangan',
            self::VERIFIED => 'Terverifikasi Amil',
            self::CONVERTED => 'Terkonfirmasi & Lunas',
            self::CANCELLED => 'Dibatalkan',
        ];
    }

    public static function label(string $status): string
    {
        return self::labels()[$status] ?? $status;
    }
}
