<?php

use App\Models\User;

test('guests are redirected to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $this->actingAs($user = User::factory()->create());

    $this->get(route('dashboard'))->assertOk();
});

test('the weekly chart counts each rice sale only on its transaction date', function () {
    $user = User::factory()->create();
    $this->actingAs($user);
    $this->freezeTime();

    $sale = App\Models\Transaction::create([
        'transaction_number' => 'TRX-1',
        'date' => today()->toDateString(),
        'customer' => 'Ahmad',
        'officer_name' => $user->name,
        'created_by' => $user->id,
    ]);
    $detail = $sale->details()->create(['type' => App\Constants\TransactionItemType::RICE_SALES]);
    $detail->riceSale()->create(['quantity' => 2.5, 'amount' => 40000]);

    $this->get(route('dashboard'))->assertInertia(fn ($page) => $page
        ->has('dailyTrends', 7)
        ->where('dailyTrends.5.rice_sales_amount', 0)
        ->where('dailyTrends.5.rice_sales_quantity', 0)
        ->where('dailyTrends.6.rice_sales_amount', 40000)
        ->where('dailyTrends.6.rice_sales_quantity', 2.5)
        ->where('dailyTrends.6.total_income', 40000)
    );
});