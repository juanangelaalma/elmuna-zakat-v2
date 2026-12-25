<?php

namespace App\Contracts;

use App\Models\Transaction;
use App\Models\User;
use App\Models\ZakatPreRegistration;
use Illuminate\Database\Eloquent\Collection;

interface ZakatPreRegistrationServiceInterface
{
    /**
     * @return array<string, mixed>
     */
    public function getCalculatorConfig(): array;

    public function createPreRegistration(array $input): ZakatPreRegistration;

    public function getList(?string $status = null, ?string $search = null): Collection;

    /**
     * @return array<string, int>
     */
    public function getStatusCounts(): array;

    public function findById(int $id): ?ZakatPreRegistration;

    public function findByCode(string $rawCodeOrPayload): ?ZakatPreRegistration;

    public function findByAccessToken(string $token): ?ZakatPreRegistration;

    public function verify(ZakatPreRegistration $registration, User $amil): ZakatPreRegistration;

    public function updateRegistration(ZakatPreRegistration $registration, array $input): ZakatPreRegistration;

    public function cancel(ZakatPreRegistration $registration, User $amil, ?string $reason = null): ZakatPreRegistration;

    public function convertToTransaction(ZakatPreRegistration $registration, User $amil, array $overrides = []): Transaction;

    /**
     * @return array{estimated_money: float, estimated_rice_kg: float, estimated_purchase_rice_kg: float}
     */
    public function calculateTotals(array $items): array;
}
