<?php

namespace App\Services;

use App\Constants\PreRegistrationStatus;
use App\Constants\TransactionItemType;
use App\Contracts\TransactionServiceInterface;
use App\Contracts\ZakatPreRegistrationRepositoryInterface;
use App\Contracts\ZakatPreRegistrationServiceInterface;
use App\DTO\TransactionDTO;
use App\Helpers\FidyahHelper;
use App\Jobs\SendWhatsAppNotification;
use App\Models\PurchaseRice;
use App\Models\Transaction;
use App\Models\User;
use App\Models\ZakatPreRegistration;
use App\Utils\PreRegistrationCodeGenerator;
use App\Utils\TransactionNumberGenerator;
use DomainException;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ZakatPreRegistrationService implements ZakatPreRegistrationServiceInterface
{
    public function __construct(
        private ZakatPreRegistrationRepositoryInterface $repository,
        private PreRegistrationCodeGenerator $codeGenerator,
        private TransactionServiceInterface $transactionService,
        private TransactionNumberGenerator $transactionNumberGenerator,
    ) {}

    public function getCalculatorConfig(): array
    {
        $defaults = defaultValue();

        $riceSalesKgPerPerson = (float) ($defaults->rice_sales_quantity ?: 2.5);
        $riceSalesDefaultAmount = (float) ($defaults->rice_sales_amount ?: 40000);
        $riceBringKgPerPerson = (float) ($defaults->rice_quantity ?: 2.5);
        $fidyahKgPerDay = (float) ($defaults->fidyah_quantity ?: 0.7);
        $fidyahAmountPerDay = (float) ($defaults->fidyah_amount ?: 35000);
        $unit = $defaults->unit ?: 'kg';

        $visibleBatches = PurchaseRice::query()
            ->with('riceItem:id,name,unit')
            ->select(
                'purchase_rices.id',
                'purchase_rices.rice_item_id',
                'purchase_rices.quantity',
                'purchase_rices.price_per_kg',
                'purchase_rices.date',
                'purchase_rices.created_at'
            )
            ->leftJoin('purchase_rice_allocations', 'purchase_rices.id', '=', 'purchase_rice_allocations.purchase_rice_id')
            ->where('purchase_rices.is_visible', true)
            ->selectRaw('purchase_rices.quantity - COALESCE(SUM(purchase_rice_allocations.quantity), 0) as remaining_quantity')
            ->groupBy(
                'purchase_rices.id',
                'purchase_rices.rice_item_id',
                'purchase_rices.quantity',
                'purchase_rices.price_per_kg',
                'purchase_rices.date',
                'purchase_rices.created_at'
            )
            ->havingRaw('remaining_quantity > 0')
            ->orderByDesc('purchase_rices.date')
            ->orderByDesc('purchase_rices.created_at')
            ->get();

        $riceOptions = $visibleBatches
            ->groupBy('rice_item_id')
            ->map(function ($batches) use ($riceSalesKgPerPerson, $unit) {
                $latest = $batches->first();
                $riceItem = $latest->riceItem;
                $availableKg = round((float) $batches->sum('remaining_quantity'), 2);
                $pricePerKg = (float) $latest->price_per_kg;
                $pricePerPerson = round($pricePerKg * $riceSalesKgPerPerson);

                return [
                    'rice_item_id' => (int) $latest->rice_item_id,
                    'name' => $riceItem?->name ?? 'Beras Masjid',
                    'unit' => $riceItem?->unit ?: $unit,
                    'available_kg' => $availableKg,
                    'price_per_kg' => $pricePerKg,
                    'kg_per_person' => $riceSalesKgPerPerson,
                    'price_per_person' => $pricePerPerson,
                ];
            })
            ->values()
            ->all();

        $totalVisibleStockKg = round(array_sum(array_column($riceOptions, 'available_kg')), 2);

        return [
            'defaults' => [
                'rice_sales_quantity' => $riceSalesKgPerPerson,
                'rice_sales_amount' => $riceSalesDefaultAmount,
                'rice_quantity' => $riceBringKgPerPerson,
                'fidyah_quantity' => $fidyahKgPerDay,
                'fidyah_amount' => $fidyahAmountPerDay,
                'unit' => $unit,
            ],
            'rice_options' => $riceOptions,
            'total_visible_stock_kg' => $totalVisibleStockKg,
        ];
    }

    public function createPreRegistration(array $input): ZakatPreRegistration
    {
        $config = $this->getCalculatorConfig();
        $defaults = $config['defaults'];

        $customer = trim($input['customer']);
        $address = isset($input['address']) && trim((string) $input['address']) !== '' ? trim((string) $input['address']) : null;
        $waNumber = ! empty($input['wa_number']) ? $this->normalizePhoneNumber((string) $input['wa_number']) : null;
        $fitrahMethod = $input['fitrah_method'];
        $familyCount = max(1, (int) $input['family_count']);

        $rawMembers = $input['family_members'] ?? [];
        $familyMembers = [];
        for ($i = 0; $i < $familyCount; $i++) {
            $name = isset($rawMembers[$i]) ? trim((string) $rawMembers[$i]) : '';
            if ($name === '') {
                $name = $i === 0 ? $customer : "{$customer} (Anggota " . ($i + 1) . ')';
            }
            $familyMembers[] = $name;
        }

        $riceItemId = null;
        $riceOptionName = null;
        $ricePricePerKg = null;

        if ($fitrahMethod === TransactionItemType::RICE_SALES) {
            $kgPerPerson = (float) $defaults['rice_sales_quantity'];
            $pricePerPerson = (float) $defaults['rice_sales_amount'];

            $requestedRiceItemId = isset($input['rice_item_id']) && $input['rice_item_id'] !== ''
                ? (int) $input['rice_item_id']
                : null;

            $selectedOption = collect($config['rice_options'])
                ->firstWhere('rice_item_id', $requestedRiceItemId);

            if ($selectedOption) {
                $riceItemId = $selectedOption['rice_item_id'];
                $riceOptionName = $selectedOption['name'];
                $ricePricePerKg = (float) $selectedOption['price_per_kg'];
                $kgPerPerson = (float) $selectedOption['kg_per_person'];
                $pricePerPerson = (float) $selectedOption['price_per_person'];
            } else {
                $riceOptionName = 'Paket Beras Standar Masjid';
                $ricePricePerKg = $kgPerPerson > 0 ? round($pricePerPerson / $kgPerPerson, 2) : null;
            }

            $items = array_map(fn (string $memberName) => [
                'customer' => $memberName,
                'item_type' => TransactionItemType::RICE_SALES,
                'detail' => [
                    'quantity' => $kgPerPerson,
                    'amount' => $pricePerPerson,
                ],
            ], $familyMembers);
        } else {
            $kgPerPerson = (float) $defaults['rice_quantity'];
            $riceOptionName = 'Beras Sendiri';

            $items = array_map(fn (string $memberName) => [
                'customer' => $memberName,
                'item_type' => TransactionItemType::RICE,
                'detail' => [
                    'quantity' => $kgPerPerson,
                ],
            ], $familyMembers);
        }

        foreach ($this->normalizeAdditionalItems($input['additional_items'] ?? [], $customer) as $extraItem) {
            $items[] = $extraItem;
        }

        $totals = $this->calculateTotals($items);

        return $this->repository->create([
            'registration_code' => $this->codeGenerator->generateCode(),
            'access_token' => $this->codeGenerator->generateAccessToken(),
            'status' => PreRegistrationStatus::PENDING,
            'customer' => $customer,
            'address' => $address,
            'wa_number' => $waNumber,
            'family_count' => $familyCount,
            'family_members' => $familyMembers,
            'fitrah_method' => $fitrahMethod,
            'rice_item_id' => $riceItemId,
            'rice_option_name' => $riceOptionName,
            'rice_price_per_kg' => $ricePricePerKg,
            'rice_kg_per_person' => $kgPerPerson,
            'items' => $items,
            'estimated_money' => $totals['estimated_money'],
            'estimated_rice_kg' => $totals['estimated_rice_kg'],
            'estimated_purchase_rice_kg' => $totals['estimated_purchase_rice_kg'],
            'notes' => isset($input['notes']) && trim((string) $input['notes']) !== '' ? trim((string) $input['notes']) : null,
        ]);
    }

    public function getList(?string $status = null, ?string $search = null): Collection
    {
        return $this->repository->getList($status, $search);
    }

    public function getStatusCounts(): array
    {
        return $this->repository->getStatusCounts();
    }

    public function findById(int $id): ?ZakatPreRegistration
    {
        return $this->repository->findById($id);
    }

    public function findByCode(string $rawCodeOrPayload): ?ZakatPreRegistration
    {
        $code = $this->codeGenerator->extractCode($rawCodeOrPayload);

        return $this->repository->findByCode($code);
    }

    public function findByAccessToken(string $token): ?ZakatPreRegistration
    {
        return $this->repository->findByAccessToken($token);
    }

    public function verify(ZakatPreRegistration $registration, User $amil): ZakatPreRegistration
    {
        if (! $registration->canVerify()) {
            throw new DomainException('Pra-pendaftaran ini tidak dapat diverifikasi pada status saat ini.');
        }

        return $this->repository->update($registration, [
            'status' => PreRegistrationStatus::VERIFIED,
            'verified_by' => $amil->id,
            'verified_at' => now(),
        ]);
    }

    public function updateRegistration(ZakatPreRegistration $registration, array $input): ZakatPreRegistration
    {
        if (! $registration->canConvert()) {
            throw new DomainException('Pra-pendaftaran yang sudah dikonfirmasi atau dibatalkan tidak dapat diubah.');
        }

        $items = $input['items'] ?? $registration->items;
        $totals = $this->calculateTotals($items);

        $waNumber = array_key_exists('wa_number', $input)
            ? (! empty($input['wa_number']) ? $this->normalizePhoneNumber((string) $input['wa_number']) : null)
            : $registration->wa_number;

        return $this->repository->update($registration, [
            'customer' => trim($input['customer'] ?? $registration->customer),
            'address' => array_key_exists('address', $input)
                ? (trim((string) $input['address']) !== '' ? trim((string) $input['address']) : null)
                : $registration->address,
            'wa_number' => $waNumber,
            'notes' => array_key_exists('notes', $input)
                ? (trim((string) $input['notes']) !== '' ? trim((string) $input['notes']) : null)
                : $registration->notes,
            'items' => $items,
            'estimated_money' => $totals['estimated_money'],
            'estimated_rice_kg' => $totals['estimated_rice_kg'],
            'estimated_purchase_rice_kg' => $totals['estimated_purchase_rice_kg'],
        ]);
    }

    public function cancel(ZakatPreRegistration $registration, User $amil, ?string $reason = null): ZakatPreRegistration
    {
        if (! $registration->canCancel()) {
            throw new DomainException('Pra-pendaftaran ini tidak dapat dibatalkan.');
        }

        return $this->repository->update($registration, [
            'status' => PreRegistrationStatus::CANCELLED,
            'cancelled_by' => $amil->id,
            'cancelled_at' => now(),
            'cancellation_reason' => $reason !== null && trim($reason) !== '' ? trim($reason) : null,
        ]);
    }

    public function convertToTransaction(ZakatPreRegistration $registration, User $amil, array $overrides = []): Transaction
    {
        $dispatchPayload = null;

        $createdTransaction = DB::transaction(function () use ($registration, $amil, $overrides, &$dispatchPayload) {
            /** @var ZakatPreRegistration $locked */
            $locked = ZakatPreRegistration::where('id', $registration->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $locked->canConvert()) {
                throw new DomainException('Pra-pendaftaran ini sudah dikonfirmasi menjadi transaksi atau telah dibatalkan.');
            }

            $customer = trim((string) ($overrides['customer'] ?? $locked->customer));
            $address = array_key_exists('address', $overrides)
                ? (trim((string) $overrides['address']) !== '' ? trim((string) $overrides['address']) : null)
                : $locked->address;
            $waNumber = array_key_exists('wa_number', $overrides)
                ? (! empty($overrides['wa_number']) ? $this->normalizePhoneNumber((string) $overrides['wa_number']) : null)
                : $locked->wa_number;
            $date = isset($overrides['date']) ? Carbon::parse($overrides['date']) : Carbon::today();
            $officerName = trim((string) ($overrides['officer_name'] ?? $amil->name));
            $items = $overrides['items'] ?? $locked->items;

            if (empty($items)) {
                throw new DomainException('Minimal harus ada satu item zakat untuk dikonfirmasi menjadi transaksi.');
            }

            $dto = new TransactionDTO(
                $this->transactionNumberGenerator->generate(),
                $date,
                $customer,
                $address ?? '',
                $waNumber,
                $officerName,
                $amil->id,
                $items
            );

            $transaction = $this->transactionService->createTransaction($dto);
            $totals = $this->calculateTotals($items);

            $locked->update([
                'status' => PreRegistrationStatus::CONVERTED,
                'customer' => $customer,
                'address' => $address,
                'wa_number' => $waNumber,
                'items' => $items,
                'estimated_money' => $totals['estimated_money'],
                'estimated_rice_kg' => $totals['estimated_rice_kg'],
                'estimated_purchase_rice_kg' => $totals['estimated_purchase_rice_kg'],
                'verified_by' => $locked->verified_by ?? $amil->id,
                'verified_at' => $locked->verified_at ?? now(),
                'converted_transaction_id' => $transaction->id,
                'converted_by' => $amil->id,
                'converted_at' => now(),
            ]);

            if (! empty($waNumber)) {
                $dispatchPayload = [
                    'id' => (string) $transaction->id,
                    'wa_number' => $waNumber,
                    'customer' => $customer,
                    'address' => $address ?? '-',
                    'officer_name' => $officerName,
                    'transaction_number' => $transaction->transaction_number,
                    'date' => $date->toDateString(),
                    'items' => $items,
                ];
            }

            return $transaction;
        });

        if ($dispatchPayload !== null) {
            SendWhatsAppNotification::dispatch(
                $dispatchPayload['id'],
                $dispatchPayload['wa_number'],
                $dispatchPayload['customer'],
                $dispatchPayload['address'],
                $dispatchPayload['officer_name'],
                $dispatchPayload['transaction_number'],
                $dispatchPayload['date'],
                $dispatchPayload['items'],
            );
        }

        return $createdTransaction;
    }

    public function calculateTotals(array $items): array
    {
        $normalized = FidyahHelper::normalizeItems($items);

        $estimatedMoney = 0.0;
        $estimatedRiceKg = 0.0;
        $estimatedPurchaseRiceKg = 0.0;

        foreach ($normalized as $item) {
            $type = $item['item_type'] ?? '';
            $detail = $item['detail'] ?? [];

            $amount = isset($detail['amount']) && $detail['amount'] !== null ? (float) $detail['amount'] : 0.0;
            $quantity = isset($detail['quantity']) && $detail['quantity'] !== null ? (float) $detail['quantity'] : 0.0;

            $estimatedMoney += $amount;

            if ($type === TransactionItemType::RICE_SALES) {
                $estimatedPurchaseRiceKg += $quantity;
            } else {
                $estimatedRiceKg += $quantity;
            }
        }

        return [
            'estimated_money' => round($estimatedMoney, 2),
            'estimated_rice_kg' => round($estimatedRiceKg, 2),
            'estimated_purchase_rice_kg' => round($estimatedPurchaseRiceKg, 2),
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function normalizeAdditionalItems(array $additionalItems, string $defaultCustomer): array
    {
        $result = [];

        foreach ($additionalItems as $item) {
            $type = $item['item_type'] ?? '';
            $giver = isset($item['customer']) && trim((string) $item['customer']) !== ''
                ? trim((string) $item['customer'])
                : $defaultCustomer;
            $detail = $item['detail'] ?? [];

            if ($type === TransactionItemType::DONATION) {
                $donationType = ($detail['donation_type'] ?? 'money') === 'rice' ? 'rice' : 'money';
                $amount = $donationType === 'money' ? (float) ($detail['amount'] ?? 0) : null;
                $quantity = $donationType === 'rice' ? (float) ($detail['quantity'] ?? 0) : null;

                if (($donationType === 'money' && $amount > 0) || ($donationType === 'rice' && $quantity > 0)) {
                    $result[] = [
                        'customer' => $giver,
                        'item_type' => TransactionItemType::DONATION,
                        'detail' => [
                            'donation_type' => $donationType,
                            'amount' => $amount,
                            'quantity' => $quantity,
                        ],
                    ];
                }
            } elseif ($type === TransactionItemType::FIDYAH) {
                $fidyahType = ($detail['fidyah_type'] ?? 'money') === 'rice' ? 'rice' : 'money';
                $dayCount = max(1, (int) ($detail['day_count'] ?? 1));
                $amount = $fidyahType === 'money' ? (float) ($detail['amount'] ?? 0) : null;
                $quantity = $fidyahType === 'rice' ? (float) ($detail['quantity'] ?? 0) : null;

                if (($fidyahType === 'money' && $amount > 0) || ($fidyahType === 'rice' && $quantity > 0)) {
                    $result[] = [
                        'customer' => $giver,
                        'item_type' => TransactionItemType::FIDYAH,
                        'detail' => [
                            'fidyah_type' => $fidyahType,
                            'day_count' => $dayCount,
                            'amount' => $amount,
                            'quantity' => $quantity,
                        ],
                    ];
                }
            } elseif ($type === TransactionItemType::WEALTH) {
                $amount = (float) ($detail['amount'] ?? 0);
                if ($amount > 0) {
                    $result[] = [
                        'customer' => $giver,
                        'item_type' => TransactionItemType::WEALTH,
                        'detail' => [
                            'amount' => $amount,
                        ],
                    ];
                }
            }
        }

        return $result;
    }

    private function normalizePhoneNumber(string $phone): string
    {
        $digits = preg_replace('/\D/', '', $phone);

        if ($digits === '') {
            return '';
        }

        if (str_starts_with($digits, '0')) {
            return '62' . substr($digits, 1);
        }

        if (! str_starts_with($digits, '62')) {
            return '62' . $digits;
        }

        return $digits;
    }
}
