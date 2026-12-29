<?php

use App\Constants\TransactionItemType;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

test('the allocation audit reports historical differences without treating matching totals as exceptions', function () {
    $this->travelTo(Carbon::parse('2027-03-07 09:00:00', 'Asia/Jakarta'));
    $actor = User::factory()->create()->id;
    $item = DB::table('rice_items')->insertGetId(['name' => 'Test rice', 'unit' => 'kg']);

    $batch = fn ($quantity) => DB::table('purchase_rices')->insertGetId([
        'rice_item_id' => $item,
        'date' => '2027-03-01',
        'quantity' => $quantity,
        'price_per_kg' => 16000,
        'created_by' => $actor,
    ]);

    $overdrawn = $batch(2.75);
    $available = $batch(10);
    $fractional = $batch(1.5);
    $batch(4.25); // No allocations should not exclude a batch from the scan.

    $riceSale = function (string $number, ?float $sold, array $allocations = [], bool $deleted = false) use ($actor) {
        $transaction = DB::table('transactions')->insertGetId([
            'transaction_number' => $number,
            'date' => '2027-03-05',
            'customer' => 'Do not export this customer',
            'wa_number' => '6281234567890',
            'officer_name' => 'Test officer',
            'created_by' => $actor,
            'deleted_at' => $deleted ? '2027-03-06 08:00:00' : null,
        ]);
        $detail = DB::table('transaction_details')->insertGetId([
            'transaction_id' => $transaction,
            'type' => TransactionItemType::RICE_SALES,
        ]);

        if ($sold === null) {
            return $detail;
        }

        $sale = DB::table('rice_sales')->insertGetId(['transaction_detail_id' => $detail, 'quantity' => $sold, 'amount' => 80000]);
        foreach ($allocations as $batchId => $quantity) {
            DB::table('purchase_rice_allocations')->insert(['rice_sales_id' => $sale, 'purchase_rice_id' => $batchId, 'quantity' => $quantity]);
        }

        return $detail;
    };

    $over = $riceSale('over', 5, [$overdrawn => 3, $available => 3]);
    $under = $riceSale('under', 2.5, [$available => 2.1]);
    $matching = $riceSale('matching', 0.3, [$available => 0.1, $fractional => 0.2]);
    $zero = $riceSale('zero-chunk', 0.41, [$available => 0.41, $fractional => 0]);
    $noAllocations = $riceSale('no-allocations', 0.7);
    $noSale = $riceSale('no-sale', null);
    $inactive = $riceSale('deleted', null, deleted: true);

    expect(Artisan::call('rice:allocation-audit', ['--connection' => config('database.default')]))->toBe(0);
    $output = Artisan::output();
    $report = json_decode($output, true, flags: JSON_THROW_ON_ERROR);
    $sales = array_column($report['sales_on_hold'], null, 'transaction_detail_id');
    $batches = array_column($report['batches_on_hold'], null, 'purchase_rice_id');

    expect($output)->not->toContain('Do not export this customer', '6281234567890')
        ->and($report['audit_started_at'])->toBe('2027-03-07T09:00:00+07:00')
        ->and($report['database_connection'])->toBe(config('database.default'))
        ->and($report['summary']['sale_rows_scanned'])->toBe(7)
        ->and($report['summary']['batches_scanned'])->toBe(4)
        ->and($report['summary']['last_allocation_id'])->toBe((int) DB::table('purchase_rice_allocations')->max('id'))
        ->and(array_keys($sales))->toBe([$over, $under, $zero, $noAllocations, $noSale, $inactive])
        ->and($sales[$over])->toMatchArray(['sold' => 500, 'allocated' => 600, 'allocated_minus_sold' => 100, 'issues' => ['over_allocated']])
        ->and($sales[$under])->toMatchArray(['sold' => 250, 'allocated' => 210, 'allocated_minus_sold' => -40, 'issues' => ['under_allocated']])
        ->and($sales[$zero])->toMatchArray(['allocated_minus_sold' => 0, 'issues' => ['non_positive_allocation']])
        ->and($sales[$noAllocations])->toMatchArray(['sold' => 70, 'allocated' => 0, 'issues' => ['missing_allocations']])
        ->and($sales[$noSale])->toMatchArray(['rice_sale_id' => null, 'sold' => null, 'allocated_minus_sold' => null, 'issues' => ['missing_rice_sale']])
        ->and($sales[$inactive])->toMatchArray(['transaction_deleted_at' => '2027-03-06 08:00:00', 'issues' => ['inactive_rice_sale_detail']])
        ->and($sales)->not->toHaveKey($matching)
        ->and(array_keys($batches))->toBe([$overdrawn, $fractional])
        ->and($batches[$overdrawn])->toMatchArray(['purchased' => 275, 'allocated' => 300, 'remaining' => -25, 'issues' => ['negative_batch_stock']])
        ->and($batches[$fractional])->toMatchArray(['purchased' => 150, 'allocated' => 20, 'remaining' => 130, 'issues' => ['non_positive_allocation']]);

    $this->assertDatabaseCount('purchase_rice_allocations', 7)
        ->assertDatabaseHas('purchase_rice_allocations', ['purchase_rice_id' => $overdrawn, 'quantity' => 3]);
});

test('the allocation audit requires an explicitly selected database connection', function () {
    $this->artisan('rice:allocation-audit')->expectsOutputToContain('Specify --connection')->assertExitCode(2);
});
