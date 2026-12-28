<?php

use App\Models\DefaultValue;
use App\Models\PurchaseRice;
use App\Models\RiceItem;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('only designated editors can manage the public information', function () {
    $settings = route('zakat-information.edit');
    $update = route('zakat-information.update');

    $this->get($settings)->assertRedirect(route('login'));
    $this->put($update, ['published' => false])->assertRedirect(route('login'));

    $user = User::factory()->create();
    $this->actingAs($user)->get($settings)->assertForbidden();
    $this->put($update, ['published' => false])->assertForbidden();

    $this->artisan('zakat-information:editor', ['email' => $user->email])->assertSuccessful();
    $this->actingAs($user->fresh())->get($settings)->assertOk();
    $this->artisan('zakat-information:editor', ['email' => $user->email, '--revoke' => true])->assertSuccessful();
    $this->actingAs($user->fresh())->put($update, ['published' => false])->assertForbidden();
});

test('guests see only published details and the current pre-registration rates', function () {
    $editor = User::factory()->create();
    $this->artisan('zakat-information:editor', ['email' => $editor->email])->assertSuccessful();

    $public = route('zakat-information.show');
    $settings = route('zakat-information.edit');
    $update = route('zakat-information.update');
    $details = [
        'schedule' => 'Setiap Jumat, 16.15–19.30 WIB',
        'location' => 'Pos di pintu timur masjid',
        'contact' => 'Meja informasi amil',
        'payment_methods' => 'Beras atau tunai di pos penerimaan',
        'requirements' => 'Bawa nama anggota keluarga',
        'faq' => "Apakah tiket wajib?\nTidak.",
    ];

    $this->get($public)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('zakat-information/show')->where('details', null)->where('calculator', null));

    $this->actingAs($editor->fresh())->put($update, ['schedule' => $details['schedule'], 'published' => false])
        ->assertRedirect($settings);
    $this->get($settings)->assertInertia(fn (Assert $page) => $page
        ->where('details.schedule', $details['schedule'])->where('published', false));
    $this->from($settings)->put($update, ['schedule' => $details['schedule'], 'published' => true])
        ->assertSessionHasErrors(['location', 'contact', 'payment_methods', 'requirements', 'faq']);
    auth()->logout();
    $this->get($public)->assertInertia(fn (Assert $page) => $page->where('details', null));

    $this->actingAs($editor->fresh())->put($update, [...$details, 'published' => true])->assertRedirect($settings);
    auth()->logout();

    $defaults = DefaultValue::firstOrFail();
    $defaults->update(['rice_quantity' => 3, 'rice_sales_quantity' => 2.5, 'rice_sales_amount' => 46500]);
    $this->get($public)->assertInertia(fn (Assert $page) => $page
        ->where('details', $details)
        ->where('calculator.defaults.rice_sales_amount', 46500)
        ->has('calculator.rice_options', 0));

    foreach (['Rojolele' => true, 'Cadangan' => false] as $name => $visible) {
        $rice = RiceItem::create(['name' => $name, 'unit' => 'kg']);
        PurchaseRice::create([
            'rice_item_id' => $rice->id,
            'date' => now()->toDateString(),
            'quantity' => 43,
            'price_per_kg' => 19000,
            'is_visible' => $visible,
            'created_by' => $editor->id,
        ]);
    }

    $registration = $this->get(route('pre-registrations.public.create'))->assertOk()->viewData('page');
    $calculator = json_decode(json_encode($registration['props']['calculator'], JSON_THROW_ON_ERROR), true, flags: JSON_THROW_ON_ERROR);
    $this->get($public)->assertInertia(fn (Assert $page) => $page
        ->where('calculator.defaults.rice_quantity', 3)
        ->has('calculator.rice_options', 1)
        ->where('calculator.rice_options.0.name', 'Rojolele')
        ->where('calculator.rice_options.0.price_per_person', 47500)
        ->where('calculator', $calculator));

    $this->actingAs($editor->fresh())->put($update, [...$details, 'published' => false])->assertRedirect($settings);
    auth()->logout();
    $this->get($public)->assertInertia(fn (Assert $page) => $page->where('details', null)->where('calculator', null));
});
