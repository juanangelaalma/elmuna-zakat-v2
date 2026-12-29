<?php

use App\Constants\PreRegistrationStatus;
use App\Constants\TransactionItemType;
use App\Jobs\SendWhatsAppNotification;
use App\Models\DefaultValue;
use App\Models\PurchaseRice;
use App\Models\PurchaseRiceAllocation;
use App\Models\Rice;
use App\Models\RiceItem;
use App\Models\RiceSale;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\User;
use App\Models\ZakatPreRegistration;
use Illuminate\Support\Facades\Bus;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    DefaultValue::create([
        'rice_sales_quantity' => 2.5,
        'rice_sales_amount' => 42000,
        'rice_quantity' => 2.5,
        'fidyah_quantity' => 0.7,
        'fidyah_amount' => 35000,
        'unit' => 'kg',
        'beneficiary_rice_kg' => 5,
    ]);
});

test('guests can view the public zakat calculator with only visible rice stock options', function () {
    $amil = User::factory()->create();

    $premiumRice = RiceItem::create(['name' => 'Beras Pandan Wangi', 'unit' => 'kg']);
    $hiddenRice = RiceItem::create(['name' => 'Beras Cadangan Amil', 'unit' => 'kg']);

    PurchaseRice::create([
        'rice_item_id' => $premiumRice->id,
        'date' => now()->toDateString(),
        'quantity' => 50,
        'price_per_kg' => 18000,
        'is_visible' => true,
        'created_by' => $amil->id,
    ]);

    PurchaseRice::create([
        'rice_item_id' => $hiddenRice->id,
        'date' => now()->toDateString(),
        'quantity' => 100,
        'price_per_kg' => 15000,
        'is_visible' => false,
        'created_by' => $amil->id,
    ]);

    $this->get('/daftar-zakat')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('pre-registrations/public-register')
            ->has('calculator.rice_options', 1)
            ->where('calculator.rice_options.0.name', 'Beras Pandan Wangi')
            ->where('calculator.rice_options.0.available_kg', 50)
            ->where('calculator.rice_options.0.price_per_person', 45000)
            ->where('calculator.total_visible_stock_kg', 50)
        );
});

test('guest can pre-register zakat fitrah with family members and optional donations without an account', function () {
    $amil = User::factory()->create();
    $riceItem = RiceItem::create(['name' => 'Beras Rojolele', 'unit' => 'kg']);

    PurchaseRice::create([
        'rice_item_id' => $riceItem->id,
        'date' => now()->toDateString(),
        'quantity' => 40,
        'price_per_kg' => 16000,
        'is_visible' => true,
        'created_by' => $amil->id,
    ]);

    $response = $this->post('/daftar-zakat', [
        'customer' => 'Ahmad Fauzi',
        'address' => 'RT 03 / RW 05',
        'wa_number' => '0812-3456-7890',
        'family_count' => 3,
        'family_members' => ['Ahmad Fauzi', 'Siti Aminah', 'Zaid Fauzi'],
        'fitrah_method' => TransactionItemType::RICE_SALES,
        'rice_item_id' => $riceItem->id,
        'notes' => 'Datang setelah Ashar',
        'additional_items' => [
            [
                'customer' => 'Ahmad Fauzi',
                'item_type' => TransactionItemType::DONATION,
                'detail' => [
                    'donation_type' => 'money',
                    'amount' => 50000,
                    'quantity' => null,
                ],
            ],
            [
                'customer' => 'Siti Aminah',
                'item_type' => TransactionItemType::FIDYAH,
                'detail' => [
                    'fidyah_type' => 'money',
                    'day_count' => 2,
                    'amount' => 35000,
                    'quantity' => null,
                ],
            ],
        ],
    ]);

    $registration = ZakatPreRegistration::first();

    expect($registration)->not->toBeNull();
    expect($registration->registration_code)->toStartWith('REG-1448-');
    expect(strlen($registration->access_token))->toBe(48);
    expect($registration->status)->toBe(PreRegistrationStatus::PENDING);
    expect($registration->wa_number)->toBe('6281234567890');
    expect($registration->family_count)->toBe(3);
    expect($registration->rice_option_name)->toBe('Beras Rojolele');
    // 3 * (2.5 * 16000 = 40000) = 120000 + 50000 infaq + (2 * 35000 = 70000) fidyah = 240000
    expect($registration->estimated_money)->toBe(240000.0);
    expect($registration->estimated_purchase_rice_kg)->toBe(7.5);
    expect($registration->estimated_rice_kg)->toBe(0.0);
    expect($registration->items)->toHaveCount(5);

    $response->assertRedirect(route('pre-registrations.public.ticket', ['token' => $registration->access_token]));
});

test('pre-registration, verification, and cancellation never affect accounting balances or rice inventory', function () {
    $amil = User::factory()->create();
    $riceItem = RiceItem::create(['name' => 'Beras Mentik', 'unit' => 'kg']);

    PurchaseRice::create([
        'rice_item_id' => $riceItem->id,
        'date' => now()->toDateString(),
        'quantity' => 30,
        'price_per_kg' => 17000,
        'is_visible' => true,
        'created_by' => $amil->id,
    ]);

    $this->post('/daftar-zakat', [
        'customer' => 'Budi Santoso',
        'wa_number' => '081399998888',
        'family_count' => 4,
        'fitrah_method' => TransactionItemType::RICE_SALES,
        'rice_item_id' => $riceItem->id,
    ])->assertRedirect();

    $registration = ZakatPreRegistration::firstOrFail();

    // Verify as Amil
    $this->actingAs($amil)
        ->post("/pre-registrations/{$registration->id}/verify")
        ->assertRedirect();

    // Check DB tables are completely untouched
    expect(Transaction::count())->toBe(0);
    expect(TransactionDetail::count())->toBe(0);
    expect(RiceSale::count())->toBe(0);
    expect(Rice::count())->toBe(0);
    expect(PurchaseRiceAllocation::count())->toBe(0);

    // Check Zakat Live public endpoint reports 0 transactions and full 30 kg untouched stock
    $this->getJson('/zakat-live/data')
        ->assertOk()
        ->assertJsonPath('today.muzakki', 0)
        ->assertJsonPath('today.total_money', 0)
        ->assertJsonPath('stock.available_kg', 30);

    // Cancel as Amil — still zero accounting impact
    $this->actingAs($amil)
        ->post("/pre-registrations/{$registration->id}/cancel", ['reason' => 'Batal'])
        ->assertRedirect();

    expect($registration->fresh()->status)->toBe(PreRegistrationStatus::CANCELLED);
    expect(Transaction::count())->toBe(0);
    expect(PurchaseRiceAllocation::count())->toBe(0);
});

test('public status lookup protects personal information and verifies ownership before showing ticket', function () {
    $this->post('/daftar-zakat', [
        'customer' => 'Dewi Lestari',
        'address' => 'Jl. Rahasia No. 12',
        'wa_number' => '085712345678',
        'family_count' => 2,
        'fitrah_method' => TransactionItemType::RICE,
    ])->assertRedirect();

    $registration = ZakatPreRegistration::firstOrFail();

    // Wrong last 4 digits must fail with generic error
    $this->post('/daftar-zakat/cek-status', [
        'registration_code' => $registration->registration_code,
        'verifier' => '9999',
    ])->assertSessionHasErrors('registration_code');

    // Non-existent code must also fail
    $this->post('/daftar-zakat/cek-status', [
        'registration_code' => 'REG-1448-ZZZZZZ',
        'verifier' => '5678',
    ])->assertSessionHasErrors('registration_code');

    // Matching last 4 digits opens private ticket
    $this->post('/daftar-zakat/cek-status', [
        'registration_code' => $registration->registration_code,
        'verifier' => '5678',
    ])->assertRedirect(route('pre-registrations.public.ticket', ['token' => $registration->access_token]));

    // Ticket masks WhatsApp number and includes QR payload
    $this->get(route('pre-registrations.public.ticket', ['token' => $registration->access_token]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('pre-registrations/public-ticket')
            ->where('registration.registration_code', $registration->registration_code)
            ->where('registration.wa_number_masked', '6285*****5678')
            ->where('registration.receipt_url', null)
        );

    // Invalid token returns 404
    $this->get('/daftar-zakat/tiket/non-existent-token-12345')->assertNotFound();
});

test('guest without WhatsApp number can check status by matching exact registered name', function () {
    $this->post('/daftar-zakat', [
        'customer' => 'Haji Sulaiman',
        'family_count' => 2,
        'fitrah_method' => TransactionItemType::RICE,
    ])->assertRedirect();

    $registration = ZakatPreRegistration::firstOrFail();

    $this->post('/daftar-zakat/cek-status', [
        'registration_code' => $registration->registration_code,
        'verifier' => 'Orang Lain',
    ])->assertSessionHasErrors('registration_code');

    $this->post('/daftar-zakat/cek-status', [
        'registration_code' => $registration->registration_code,
        'verifier' => 'haji sulaiman',
    ])->assertRedirect(route('pre-registrations.public.ticket', ['token' => $registration->access_token]));
});

test('amil routes require authentication and support code and QR URL lookup', function () {
    $this->post('/daftar-zakat', [
        'customer' => 'Rahmat Hidayat',
        'wa_number' => '081211112222',
        'family_count' => 2,
        'fitrah_method' => TransactionItemType::RICE,
    ])->assertRedirect();

    $registration = ZakatPreRegistration::firstOrFail();

    // Guest is redirected to login
    $this->get('/pre-registrations')->assertRedirect(route('login'));
    $this->get('/pre-registrations/lookup?code=' . $registration->registration_code)->assertRedirect(route('login'));

    $amil = User::factory()->create();

    // Raw code lookup
    $this->actingAs($amil)
        ->get('/pre-registrations/lookup?code=' . strtolower($registration->registration_code))
        ->assertRedirect(route('pre-registrations.show', ['id' => $registration->id]));

    // Full QR URL lookup
    $qrUrl = route('pre-registrations.lookup', ['code' => $registration->registration_code]);
    $this->actingAs($amil)
        ->get('/pre-registrations/lookup?code=' . urlencode($qrUrl))
        ->assertRedirect(route('pre-registrations.show', ['id' => $registration->id]));
});

test('amil payment confirmation converts pre-registration atomically, allocates stock, sends WhatsApp, generates digital receipt, and prevents duplicates', function () {
    Bus::fake();

    $amil = User::factory()->create(['name' => 'Ustadz Amil']);
    $riceItem = RiceItem::create(['name' => 'Beras Cianjur', 'unit' => 'kg']);

    PurchaseRice::create([
        'rice_item_id' => $riceItem->id,
        'date' => now()->toDateString(),
        'quantity' => 20.25,
        'price_per_kg' => 16000,
        'is_visible' => true,
        'created_by' => $amil->id,
    ]);

    $this->post('/daftar-zakat', [
        'customer' => 'Keluarga Hasan',
        'address' => 'Perumahan Al Munawwar Blok B2',
        'wa_number' => '081298765432',
        'family_count' => 2,
        'family_members' => ['Hasan', 'Fatimah'],
        'fitrah_method' => TransactionItemType::RICE_SALES,
        'rice_item_id' => $riceItem->id,
    ])->assertRedirect();

    $registration = ZakatPreRegistration::firstOrFail();

    // Verify then convert
    $this->actingAs($amil)
        ->post("/pre-registrations/{$registration->id}/verify")
        ->assertRedirect();

    $convertResponse = $this->actingAs($amil)
        ->post("/pre-registrations/{$registration->id}/convert", [
            'date' => now()->toDateString(),
            'officer_name' => $amil->name,
        ]);

    $transaction = Transaction::first();
    expect($transaction)->not->toBeNull();
    $convertResponse->assertRedirect(route('transactionDetail', $transaction->id));

    $registration->refresh();
    expect($registration->status)->toBe(PreRegistrationStatus::CONVERTED);
    expect($registration->converted_transaction_id)->toBe($transaction->id);
    expect($registration->converted_by)->toBe($amil->id);

    // Transaction & stock allocation integrity
    expect(TransactionDetail::where('transaction_id', $transaction->id)->count())->toBe(2);
    expect((float) RiceSale::sum('quantity'))->toBe(5.0);
    expect((float) RiceSale::sum('amount'))->toBe(80000.0);
    expect((float) PurchaseRiceAllocation::sum('quantity'))->toBe(5.0);

    $this->get(route('purchases'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('purchases/purchases')
        ->where('totalStocks', 15.25)
        ->where('visibleAvailableStock', 15.25));

    // WhatsApp job dispatched once
    Bus::assertDispatchedTimes(SendWhatsAppNotification::class, 1);

    // Public ticket now exposes signed digital receipt URL that streams PDF
    $ticketResponse = $this->get(route('pre-registrations.public.ticket', ['token' => $registration->access_token]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('registration.status', PreRegistrationStatus::CONVERTED)
            ->where('registration.transaction_number', $transaction->transaction_number)
            ->where('registration.receipt_url', fn ($url) => is_string($url) && str_contains($url, 'signature='))
        );

    $receiptUrl = $ticketResponse->viewData('page')['props']['registration']['receipt_url'];
    $this->get($receiptUrl)
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');

    // Duplicate conversion attempt must be blocked with zero duplicate records
    $this->actingAs($amil)
        ->post("/pre-registrations/{$registration->id}/convert")
        ->assertRedirect()
        ->assertSessionHas('error');

    expect(Transaction::count())->toBe(1);
    expect((float) PurchaseRiceAllocation::sum('quantity'))->toBe(5.0);
    Bus::assertDispatchedTimes(SendWhatsAppNotification::class, 1);
});

test('conversion rolls back cleanly when mosque rice stock is insufficient', function () {
    Bus::fake();

    $amil = User::factory()->create();

    // No PurchaseRice stock available
    $this->post('/daftar-zakat', [
        'customer' => 'Muzakki Stok Kurang',
        'wa_number' => '081200001111',
        'family_count' => 2,
        'fitrah_method' => TransactionItemType::RICE_SALES,
    ])->assertRedirect();

    $registration = ZakatPreRegistration::firstOrFail();

    $this->actingAs($amil)
        ->post("/pre-registrations/{$registration->id}/convert")
        ->assertRedirect()
        ->assertSessionHas('error');

    expect($registration->fresh()->status)->toBe(PreRegistrationStatus::PENDING);
    expect($registration->fresh()->converted_transaction_id)->toBeNull();
    expect(Transaction::count())->toBe(0);
    expect(TransactionDetail::count())->toBe(0);
    Bus::assertNotDispatched(SendWhatsAppNotification::class);
});

test('existing walk-in transaction creation remains fully supported', function () {
    Bus::fake();

    $amil = User::factory()->create();

    $response = $this->actingAs($amil)->post('/transactions/store', [
        'date' => now()->toDateString(),
        'customer' => 'Walk-in Muzakki',
        'address' => 'Sebelah Masjid',
        'wa_number' => '081355556666',
        'officer_name' => $amil->name,
        'items' => [
            [
                'customer' => 'Walk-in Muzakki',
                'item_type' => TransactionItemType::RICE,
                'detail' => ['quantity' => 2.5],
            ],
        ],
    ]);

    $transaction = Transaction::first();
    expect($transaction)->not->toBeNull();
    $response->assertRedirect(route('transactionDetail', $transaction->id));
    expect(ZakatPreRegistration::count())->toBe(0);
    Bus::assertDispatchedTimes(SendWhatsAppNotification::class, 1);
});

test('a rice sale can consume the exact fractional stock left across two batches', function () {
    Bus::fake();

    $amil = User::factory()->create();
    $riceItem = RiceItem::create(['name' => 'Beras Cianjur', 'unit' => 'kg']);
    foreach ([0.1, 0.7] as $index => $quantity) {
        PurchaseRice::create([
            'rice_item_id' => $riceItem->id,
            'date' => now()->subDays(2 - $index)->toDateString(),
            'quantity' => $quantity,
            'price_per_kg' => 16000,
            'is_visible' => true,
            'created_by' => $amil->id,
        ]);
    }

    $payload = [
        'date' => now()->toDateString(),
        'customer' => 'Walk-in Muzakki',
        'address' => 'Sebelah Masjid',
        'wa_number' => null,
        'officer_name' => $amil->name,
        'items' => [[
            'customer' => 'Walk-in Muzakki',
            'item_type' => TransactionItemType::RICE_SALES,
            'detail' => ['quantity' => 0.81, 'amount' => 12960],
        ]],
    ];

    $this->actingAs($amil)->withoutExceptionHandling();
    expect(fn () => $this->post('/transactions/store', $payload))
        ->toThrow(Exception::class, 'Stok tidak cukup untuk memenuhi transaksi.');
    $this->assertDatabaseEmpty('purchase_rice_allocations');

    $payload['items'][0]['detail'] = ['quantity' => 0.8, 'amount' => 12800];
    $response = $this->post('/transactions/store', $payload);
    $response->assertRedirectToRoute('transactionDetail', Transaction::sole()->id);

    $sale = RiceSale::sole();
    expect(PurchaseRiceAllocation::where('rice_sales_id', $sale->id)->orderBy('quantity')->pluck('quantity')->map(fn ($quantity) => (float) $quantity)->all())
        ->toBe([0.1, 0.7]);
});
