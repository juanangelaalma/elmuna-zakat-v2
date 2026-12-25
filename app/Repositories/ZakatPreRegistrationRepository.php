<?php

namespace App\Repositories;

use App\Constants\PreRegistrationStatus;
use App\Contracts\ZakatPreRegistrationRepositoryInterface;
use App\Models\ZakatPreRegistration;
use Illuminate\Database\Eloquent\Collection;

class ZakatPreRegistrationRepository implements ZakatPreRegistrationRepositoryInterface
{
    public function getList(?string $status = null, ?string $search = null): Collection
    {
        $query = ZakatPreRegistration::with([
            'riceItem:id,name,unit',
            'verifiedBy:id,name',
            'convertedBy:id,name',
            'convertedTransaction:id,transaction_number,date,is_wa_sent',
        ])->orderByDesc('created_at')->orderByDesc('id');

        if ($status && in_array($status, PreRegistrationStatus::all(), true)) {
            $query->where('status', $status);
        }

        if ($search !== null && trim($search) !== '') {
            $term = '%' . trim($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->where('registration_code', 'like', $term)
                    ->orWhere('customer', 'like', $term)
                    ->orWhere('wa_number', 'like', $term)
                    ->orWhere('address', 'like', $term);
            });
        }

        return $query->get();
    }

    public function getStatusCounts(): array
    {
        $rows = ZakatPreRegistration::selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->all();

        $counts = [
            'all' => array_sum($rows),
            PreRegistrationStatus::PENDING => (int) ($rows[PreRegistrationStatus::PENDING] ?? 0),
            PreRegistrationStatus::VERIFIED => (int) ($rows[PreRegistrationStatus::VERIFIED] ?? 0),
            PreRegistrationStatus::CONVERTED => (int) ($rows[PreRegistrationStatus::CONVERTED] ?? 0),
            PreRegistrationStatus::CANCELLED => (int) ($rows[PreRegistrationStatus::CANCELLED] ?? 0),
        ];

        return $counts;
    }

    public function findById(int $id): ?ZakatPreRegistration
    {
        return ZakatPreRegistration::with([
            'riceItem:id,name,unit',
            'verifiedBy:id,name',
            'convertedBy:id,name',
            'cancelledBy:id,name',
            'convertedTransaction:id,transaction_number,date,is_wa_sent',
        ])->find($id);
    }

    public function findByCode(string $code): ?ZakatPreRegistration
    {
        return ZakatPreRegistration::with([
            'riceItem:id,name,unit',
            'verifiedBy:id,name',
            'convertedBy:id,name',
            'cancelledBy:id,name',
            'convertedTransaction:id,transaction_number,date,is_wa_sent',
        ])->where('registration_code', strtoupper(trim($code)))->first();
    }

    public function findByAccessToken(string $token): ?ZakatPreRegistration
    {
        return ZakatPreRegistration::with([
            'riceItem:id,name,unit',
            'verifiedBy:id,name',
            'convertedBy:id,name',
            'cancelledBy:id,name',
            'convertedTransaction:id,transaction_number,date,is_wa_sent',
        ])->where('access_token', $token)->first();
    }

    public function create(array $data): ZakatPreRegistration
    {
        return ZakatPreRegistration::create($data);
    }

    public function update(ZakatPreRegistration $registration, array $data): ZakatPreRegistration
    {
        $registration->update($data);

        return $registration->fresh([
            'riceItem:id,name,unit',
            'verifiedBy:id,name',
            'convertedBy:id,name',
            'cancelledBy:id,name',
            'convertedTransaction:id,transaction_number,date,is_wa_sent',
        ]);
    }
}
