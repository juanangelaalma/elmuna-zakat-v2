<?php

namespace App\Http\Controllers;

use App\Constants\PreRegistrationStatus;
use App\Contracts\ZakatPreRegistrationServiceInterface;
use App\Http\Requests\PreRegistrationConvertRequest;
use App\Http\Requests\PreRegistrationUpdateRequest;
use App\Models\PurchaseRice;
use App\Models\PurchaseRiceAllocation;
use App\Models\ZakatPreRegistration;
use DomainException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PreRegistrationController extends Controller
{
    public function __construct(
        private ZakatPreRegistrationServiceInterface $service
    ) {}

    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $search = $request->query('search');

        $registrations = $this->service->getList(
            is_string($status) ? $status : null,
            is_string($search) ? $search : null
        )->map(fn (ZakatPreRegistration $reg) => $this->serializeAdminRegistration($reg))->values();

        return Inertia::render('pre-registrations/index', [
            'registrations' => $registrations,
            'counts' => $this->service->getStatusCounts(),
            'filters' => [
                'status' => is_string($status) ? $status : 'all',
                'search' => is_string($search) ? $search : '',
            ],
            'availableStock' => $this->getAvailableTotalStock(),
        ]);
    }

    public function lookup(Request $request): RedirectResponse|JsonResponse
    {
        $rawCode = trim((string) $request->input('code', ''));

        if ($rawCode === '') {
            if ($request->wantsJson()) {
                return response()->json([
                    'found' => false,
                    'message' => 'Masukkan kode pra-pendaftaran atau pindai QR code.',
                ], 422);
            }

            return redirect()->route('pre-registrations.index')
                ->with('error', 'Masukkan kode pra-pendaftaran atau pindai QR code.');
        }

        $registration = $this->service->findByCode($rawCode);

        if (! $registration) {
            if ($request->wantsJson()) {
                return response()->json([
                    'found' => false,
                    'message' => 'Kode pra-pendaftaran tidak ditemukan.',
                ], 404);
            }

            return redirect()->route('pre-registrations.index')
                ->with('error', "Pra-pendaftaran dengan kode \"{$rawCode}\" tidak ditemukan.");
        }

        if ($request->wantsJson()) {
            return response()->json([
                'found' => true,
                'id' => $registration->id,
                'registration_code' => $registration->registration_code,
                'redirect_url' => route('pre-registrations.show', ['id' => $registration->id]),
            ]);
        }

        return redirect()->route('pre-registrations.show', ['id' => $registration->id]);
    }

    public function show(int $id): Response|RedirectResponse
    {
        $registration = $this->service->findById($id);

        if (! $registration) {
            return redirect()->route('pre-registrations.index')
                ->with('error', 'Pra-pendaftaran tidak ditemukan.');
        }

        return Inertia::render('pre-registrations/show', [
            'registration' => $this->serializeAdminRegistration($registration),
            'availableStock' => $this->getAvailableTotalStock(),
        ]);
    }

    public function verify(Request $request, int $id): RedirectResponse
    {
        $registration = $this->service->findById($id);

        if (! $registration) {
            return redirect()->route('pre-registrations.index')
                ->with('error', 'Pra-pendaftaran tidak ditemukan.');
        }

        try {
            $this->service->verify($registration, $request->user());
        } catch (DomainException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }

        return redirect()->back()->with('success', 'Data pra-pendaftaran berhasil diverifikasi. Silakan konfirmasi pembayaran setelah dana/beras diterima.');
    }

    public function update(PreRegistrationUpdateRequest $request, int $id): RedirectResponse
    {
        $registration = $this->service->findById($id);

        if (! $registration) {
            return redirect()->route('pre-registrations.index')
                ->with('error', 'Pra-pendaftaran tidak ditemukan.');
        }

        try {
            $this->service->updateRegistration($registration, $request->validated());
        } catch (DomainException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }

        return redirect()->back()->with('success', 'Perubahan data pra-pendaftaran berhasil disimpan.');
    }

    public function convert(PreRegistrationConvertRequest $request, int $id): RedirectResponse
    {
        $registration = $this->service->findById($id);

        if (! $registration) {
            return redirect()->route('pre-registrations.index')
                ->with('error', 'Pra-pendaftaran tidak ditemukan.');
        }

        try {
            $transaction = $this->service->convertToTransaction(
                $registration,
                $request->user(),
                $request->validated()
            );
        } catch (DomainException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        } catch (\Throwable $e) {
            return redirect()->back()->with('error', 'Gagal mengonfirmasi pembayaran: ' . $e->getMessage());
        }

        return redirect()
            ->route('transactionDetail', $transaction->id)
            ->with('success', "Pembayaran dikonfirmasi! Transaksi {$transaction->transaction_number} berhasil dicatat dan bukti digital siap diakses.");
    }

    public function cancel(Request $request, int $id): RedirectResponse
    {
        $registration = $this->service->findById($id);

        if (! $registration) {
            return redirect()->route('pre-registrations.index')
                ->with('error', 'Pra-pendaftaran tidak ditemukan.');
        }

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        try {
            $this->service->cancel($registration, $request->user(), $validated['reason'] ?? null);
        } catch (DomainException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }

        return redirect()->back()->with('success', 'Pra-pendaftaran berhasil dibatalkan.');
    }

    private function getAvailableTotalStock(): float
    {
        $totalPurchased = (float) PurchaseRice::sum('quantity');
        $totalAllocated = (float) PurchaseRiceAllocation::sum('quantity');

        return round(max(0, $totalPurchased - $totalAllocated), 2);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeAdminRegistration(ZakatPreRegistration $registration): array
    {
        return [
            'id' => $registration->id,
            'registration_code' => $registration->registration_code,
            'status' => $registration->status,
            'status_label' => PreRegistrationStatus::label($registration->status),
            'customer' => $registration->customer,
            'address' => $registration->address,
            'wa_number' => $registration->wa_number,
            'family_count' => $registration->family_count,
            'family_members' => $registration->family_members ?? [],
            'fitrah_method' => $registration->fitrah_method,
            'rice_item_id' => $registration->rice_item_id,
            'rice_option_name' => $registration->rice_option_name,
            'rice_price_per_kg' => $registration->rice_price_per_kg,
            'rice_kg_per_person' => $registration->rice_kg_per_person,
            'items' => $registration->items ?? [],
            'estimated_money' => $registration->estimated_money,
            'estimated_rice_kg' => $registration->estimated_rice_kg,
            'estimated_purchase_rice_kg' => $registration->estimated_purchase_rice_kg,
            'notes' => $registration->notes,
            'verified_by_name' => $registration->verifiedBy?->name,
            'verified_at' => $registration->verified_at?->toIso8601String(),
            'converted_transaction_id' => $registration->converted_transaction_id,
            'converted_transaction_number' => $registration->convertedTransaction?->transaction_number,
            'converted_by_name' => $registration->convertedBy?->name,
            'converted_at' => $registration->converted_at?->toIso8601String(),
            'cancelled_by_name' => $registration->cancelledBy?->name,
            'cancelled_at' => $registration->cancelled_at?->toIso8601String(),
            'cancellation_reason' => $registration->cancellation_reason,
            'created_at' => $registration->created_at?->toIso8601String(),
            'can_verify' => $registration->canVerify(),
            'can_convert' => $registration->canConvert(),
            'can_cancel' => $registration->canCancel(),
            'public_ticket_url' => route('pre-registrations.public.ticket', ['token' => $registration->access_token]),
        ];
    }
}
