<?php

namespace App\Contracts;

use App\Models\ZakatPreRegistration;
use Illuminate\Database\Eloquent\Collection;

interface ZakatPreRegistrationRepositoryInterface
{
    public function getList(?string $status = null, ?string $search = null): Collection;

    /**
     * @return array<string, int>
     */
    public function getStatusCounts(): array;

    public function findById(int $id): ?ZakatPreRegistration;

    public function findByCode(string $code): ?ZakatPreRegistration;

    public function findByAccessToken(string $token): ?ZakatPreRegistration;

    public function create(array $data): ZakatPreRegistration;

    public function update(ZakatPreRegistration $registration, array $data): ZakatPreRegistration;
}
