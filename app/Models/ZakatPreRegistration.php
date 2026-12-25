<?php

namespace App\Models;

use App\Constants\PreRegistrationStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ZakatPreRegistration extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'family_count' => 'integer',
        'family_members' => 'array',
        'items' => 'array',
        'rice_price_per_kg' => 'float',
        'rice_kg_per_person' => 'float',
        'estimated_money' => 'float',
        'estimated_rice_kg' => 'float',
        'estimated_purchase_rice_kg' => 'float',
        'verified_at' => 'datetime',
        'converted_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function riceItem(): BelongsTo
    {
        return $this->belongsTo(RiceItem::class);
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function convertedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'converted_by');
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function convertedTransaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class, 'converted_transaction_id');
    }

    public function canVerify(): bool
    {
        return $this->status === PreRegistrationStatus::PENDING;
    }

    public function canConvert(): bool
    {
        return in_array($this->status, [
            PreRegistrationStatus::PENDING,
            PreRegistrationStatus::VERIFIED,
        ], true) && $this->converted_transaction_id === null;
    }

    public function canCancel(): bool
    {
        return in_array($this->status, [
            PreRegistrationStatus::PENDING,
            PreRegistrationStatus::VERIFIED,
        ], true);
    }

    public function isConverted(): bool
    {
        return $this->status === PreRegistrationStatus::CONVERTED || $this->converted_transaction_id !== null;
    }

    public function maskedWaNumber(): ?string
    {
        if (empty($this->wa_number)) {
            return null;
        }

        $digits = preg_replace('/\D/', '', $this->wa_number);
        $length = strlen($digits);

        if ($length <= 4) {
            return str_repeat('*', $length);
        }

        $prefix = substr($digits, 0, min(4, $length - 4));
        $suffix = substr($digits, -4);

        return $prefix . str_repeat('*', max(2, $length - strlen($prefix) - 4)) . $suffix;
    }

    /**
     * Privacy-preserving verification for public status lookup.
     * Requires matching full/last-4 WhatsApp digits when WA number exists,
     * or exact case-insensitive customer name when no WA number was provided.
     */
    public function matchesVerification(string $verifier): bool
    {
        $cleanVerifier = trim($verifier);

        if ($cleanVerifier === '') {
            return false;
        }

        if (! empty($this->wa_number)) {
            $storedDigits = preg_replace('/\D/', '', $this->wa_number);
            $inputDigits = preg_replace('/\D/', '', $cleanVerifier);

            if ($inputDigits === '') {
                return false;
            }

            if (strlen($inputDigits) === 4) {
                return hash_equals(substr($storedDigits, -4), $inputDigits);
            }

            $normalized = $inputDigits;
            if (str_starts_with($normalized, '0')) {
                $normalized = '62' . substr($normalized, 1);
            } elseif (! str_starts_with($normalized, '62')) {
                $normalized = '62' . $normalized;
            }

            return hash_equals($storedDigits, $normalized);
        }

        return mb_strtolower(trim($this->customer)) === mb_strtolower($cleanVerifier);
    }
}
