<?php

use App\Contracts\ZakatPreRegistrationServiceInterface;
use App\Http\Controllers\{PurchaseController, RiceItemController, DashboardController, ExpenseController};
use App\Http\Controllers\PreRegistrationController;
use App\Http\Controllers\PublicPreRegistrationController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\ZakatInformationController;
use App\Http\Controllers\ZakatLiveDashboardController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use App\Http\Controllers\DefaultValueController;

Route::get('/', function (ZakatPreRegistrationServiceInterface $service) {
    return Inertia::render('welcome', [
        'calculator' => $service->getCalculatorConfig(),
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::inertia('/meet-zaki', 'meet-zaki')->name('meet-zaki');
Route::get('/informasi-zakat', [ZakatInformationController::class, 'show'])->name('zakat-information.show');

// Public live dashboard — no auth required
Route::get('/zakat-live', [ZakatLiveDashboardController::class, 'index'])->name('zakat-live');
Route::get('/zakat-live/data', [ZakatLiveDashboardController::class, 'data'])->name('zakat-live.data');

// Public Ramadan 1448 H zakat pre-registration — no account required
Route::get('/daftar-zakat', [PublicPreRegistrationController::class, 'create'])
    ->name('pre-registrations.public.create');
Route::post('/daftar-zakat', [PublicPreRegistrationController::class, 'store'])
    ->middleware('throttle:20,1')
    ->name('pre-registrations.public.store');
Route::get('/daftar-zakat/cek-status', [PublicPreRegistrationController::class, 'statusForm'])
    ->name('pre-registrations.public.status');
Route::post('/daftar-zakat/cek-status', [PublicPreRegistrationController::class, 'lookupStatus'])
    ->middleware('throttle:15,1')
    ->name('pre-registrations.public.lookup');
Route::get('/daftar-zakat/tiket/{token}', [PublicPreRegistrationController::class, 'ticket'])
    ->name('pre-registrations.public.ticket');

// Public receipt — accessible via signed URL only (no auth required, but signature must be valid)
Route::get('/transactions/{id}/receipt', [TransactionController::class, 'receipt'])
    ->middleware('signed')
    ->name('transactions.receipt');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::middleware('can:manage-zakat-information')->group(function () {
        Route::get('pengaturan-informasi-zakat', [ZakatInformationController::class, 'edit'])->name('zakat-information.edit');
        Route::put('pengaturan-informasi-zakat', [ZakatInformationController::class, 'update'])->name('zakat-information.update');
    });

    Route::resource('expenses', ExpenseController::class);

    Route::get('purchases', [PurchaseController::class, 'index'])->name('purchases');
    Route::get('purchases/create', [PurchaseController::class, 'create'])->name('purchaseCreate');
    Route::post('purchases/store', [PurchaseController::class, 'store'])->name('purchaseStore');
    
    Route::get('rice-items', [RiceItemController::class, 'index'])->name('riceItems');
    Route::get('rice-items/create', [RiceItemController::class, 'create'])->name('riceItemCreate');
    Route::post('rice-item/store', [RiceItemController::class, 'store'])->name('riceItemStore');
    
    Route::get('transactions/index', [TransactionController::class, 'index'])->name('transactions');
    Route::get('transactions/trash', [TransactionController::class, 'trash'])->name('transactions.trash');
    Route::get('transactions/wa-management', [TransactionController::class, 'waManagement'])->name('transactions.waManagement');
    Route::post('transactions/bulk-resend-wa', [TransactionController::class, 'bulkResendWa'])->name('transactions.bulkResendWa');
    Route::get('transactions/create', [TransactionController::class, 'create'])->name('transactionCreate');
    Route::get('transactions/{id}', [TransactionController::class, 'show'])->name('transactionDetail');
    Route::post('transactions/{id}/resend-wa', [TransactionController::class, 'resendWa'])->name('transactions.resendWa');
    Route::get('transactions/{id}/manual-wa', [TransactionController::class, 'manualWa'])->name('transactions.manualWa');
    Route::post('transactions/{id}/mark-wa-sent', [TransactionController::class, 'markWaSent'])->name('transactions.markWaSent');
    // receipt route dipindah ke public section di atas dengan middleware 'signed'
    // admin dapat akses receipt via route ini, lalu di-redirect ke signed URL
    Route::get('transactions/{id}/receipt/view', [TransactionController::class, 'receiptForAdmin'])->name('transactions.receipt.admin');
    Route::post('transactions/store', [TransactionController::class, 'store'])->name('transactionStore');
    Route::delete('transactions/{id}', [TransactionController::class, 'destroy'])->name('transactions.destroy');
    Route::patch('transactions/{id}/restore', [TransactionController::class, 'restore'])->name('transactions.restore');
    
    // Transaction detail routes
    Route::get('transactions/details/rice-sales', [TransactionController::class, 'riceSales'])->name('transactions.riceSales');
    Route::get('transactions/details/rices', [TransactionController::class, 'rice'])->name('transactions.rice');
    Route::get('transactions/details/donations', [TransactionController::class, 'donations'])->name('transactions.donations');
    Route::get('transactions/details/fidyahs', [TransactionController::class, 'fidyahs'])->name('transactions.fidyahs');
    Route::get('transactions/details/wealths', [TransactionController::class, 'wealths'])->name('transactions.wealths');
    
    // Export routes
    Route::get('transactions/details/rice-sales/export', [TransactionController::class, 'exportRiceSales'])->name('transactions.riceSales.export');
    Route::get('transactions/details/rices/export', [TransactionController::class, 'exportRice'])->name('transactions.rice.export');
    Route::get('transactions/details/donations/export', [TransactionController::class, 'exportDonations'])->name('transactions.donations.export');
    Route::get('transactions/details/fidyahs/export', [TransactionController::class, 'exportFidyahs'])->name('transactions.fidyahs.export');
    Route::get('transactions/details/wealths/export', [TransactionController::class, 'exportWealths'])->name('transactions.wealths.export');

    Route::get('default-value', [DefaultValueController::class, 'index'])->name('defaultValue');
    Route::patch('default-value', [DefaultValueController::class, 'update'])->name('defaultValueUpdate');

    // Shift Handover routes
    Route::get('shift-handovers', [\App\Http\Controllers\ShiftHandoverController::class, 'index'])->name('shift-handovers.index');
    Route::get('shift-handovers/create', [\App\Http\Controllers\ShiftHandoverController::class, 'create'])->name('shift-handovers.create');
    Route::post('shift-handovers', [\App\Http\Controllers\ShiftHandoverController::class, 'store'])->name('shift-handovers.store');
    Route::get('shift-handovers/{id}', [\App\Http\Controllers\ShiftHandoverController::class, 'show'])->name('shift-handovers.show');
    Route::get('shift-handovers/{id}/pdf', [\App\Http\Controllers\ShiftHandoverController::class, 'exportPdf'])->name('shift-handovers.pdf');

    // Amil Pre-Registration routes
    Route::get('pre-registrations', [PreRegistrationController::class, 'index'])->name('pre-registrations.index');
    Route::get('pre-registrations/lookup', [PreRegistrationController::class, 'lookup'])->name('pre-registrations.lookup');
    Route::get('pre-registrations/{id}', [PreRegistrationController::class, 'show'])->whereNumber('id')->name('pre-registrations.show');
    Route::patch('pre-registrations/{id}', [PreRegistrationController::class, 'update'])->whereNumber('id')->name('pre-registrations.update');
    Route::post('pre-registrations/{id}/verify', [PreRegistrationController::class, 'verify'])->whereNumber('id')->name('pre-registrations.verify');
    Route::post('pre-registrations/{id}/convert', [PreRegistrationController::class, 'convert'])->whereNumber('id')->name('pre-registrations.convert');
    Route::post('pre-registrations/{id}/cancel', [PreRegistrationController::class, 'cancel'])->whereNumber('id')->name('pre-registrations.cancel');
});

require __DIR__.'/settings.php';
