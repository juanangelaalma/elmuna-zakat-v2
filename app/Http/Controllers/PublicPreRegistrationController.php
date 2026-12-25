<?php

namespace App\Http\Controllers;

use App\Constants\PreRegistrationStatus;
use App\Contracts\ZakatPreRegistrationServiceInterface;
use App\Http\Requests\PublicPreRegistrationLookupRequest;
use App\Http\Requests\PublicPreRegistrationStoreRequest;
use App\Models\ZakatPreRegistration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;

class PublicPreRegistrationController extends Controller
{
    public function __construct(
        private ZakatPreRegistrationServiceInterface $service
    ) {}

    public function create(): Response
    {
        return Inertia::render('pre-registrations/public-register', [
            'calculator' => $this->service->getCalculatorConfig(),
        ]);
    }

    public function store(PublicPreRegistrationStoreRequest $request): RedirectResponse
    {
        $registration = $this->service->createPreRegistration($request->validated());

        return redirect()
            ->route('pre-registrations.public.ticket', ['token' => $registration->access_token])
            ->with('success', 'Pra-pendaftaran zakat berhasil dibuat. Simpan kode dan QR ini untuk ditunjukkan kepada amil di masjid.');
    }

    public function statusForm(): Response
    {
        return Inertia::render('pre-registrations/public-status');
    }

    public function lookupStatus(PublicPreRegistrationLookupRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $registration = $this->service->findByCode($validated['registration_code']);

        if (! $registration || ! $registration->matchesVerification($validated['verifier'])) {
            return back()
                ->withErrors([
                    'registration_code' => 'Data pra-pendaftaran tidak ditemukan atau verifikasi tidak cocok. Periksa kode pendaftaran dan 4 digit terakhir nomor WhatsApp (atau nama jika tanpa WhatsApp).',
                ])
                ->withInput($request->only('registration_code'));
        }

        return redirect()->route('pre-registrations.public.ticket', [
            'token' => $registration->access_token,
        ]);
    }

    public function ticket(string $token): Response
    {
        $registration = $this->service->findByAccessToken($token);

        if (! $registration) {
            abort(404, 'Tiket pra-pendaftaran tidak ditemukan.');
        }

        return Inertia::render('pre-registrations/public-ticket', [
            'registration' => $this->serializePublicTicket($registration),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializePublicTicket(ZakatPreRegistration $registration): array
    {
        $receiptUrl = null;
        $transactionNumber = null;

        if ($registration->converted_transaction_id && $registration->convertedTransaction) {
            $receiptUrl = URL::signedRoute('transactions.receipt', [
                'id' => $registration->converted_transaction_id,
            ]);
            $transactionNumber = $registration->convertedTransaction->transaction_number;
        }

        return [
            'registration_code' => $registration->registration_code,
            'status' => $registration->status,
            'status_label' => PreRegistrationStatus::label($registration->status),
            'customer' => $registration->customer,
            'address' => $registration->address,
            'wa_number_masked' => $registration->maskedWaNumber(),
            'has_wa_number' => ! empty($registration->wa_number),
            'family_count' => $registration->family_count,
            'family_members' => $registration->family_members ?? [],
            'fitrah_method' => $registration->fitrah_method,
            'rice_option_name' => $registration->rice_option_name,
            'rice_price_per_kg' => $registration->rice_price_per_kg,
            'rice_kg_per_person' => $registration->rice_kg_per_person,
            'items' => $registration->items ?? [],
            'estimated_money' => $registration->estimated_money,
            'estimated_rice_kg' => $registration->estimated_rice_kg,
            'estimated_purchase_rice_kg' => $registration->estimated_purchase_rice_kg,
            'notes' => $registration->notes,
            'created_at' => $registration->created_at?->toIso8601String(),
            'verified_at' => $registration->verified_at?->toIso8601String(),
            'converted_at' => $registration->converted_at?->toIso8601String(),
            'cancelled_at' => $registration->cancelled_at?->toIso8601String(),
            'cancellation_reason' => $registration->cancellation_reason,
            'transaction_number' => $transactionNumber,
            'receipt_url' => $receiptUrl,
            'qr_payload' => route('pre-registrations.lookup', ['code' => $registration->registration_code]),
            'ticket_url' => route('pre-registrations.public.ticket', ['token' => $registration->access_token]),
        ];
    }
}
