<?php

use App\Models\User;
use App\Services\LedgerService;
use Database\Seeders\LedgerSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->seed(LedgerSeeder::class);
    $this->ledger = app(LedgerService::class);
    $this->actor = User::factory()->create()->id;
    $this->period = DB::table('ledger_periods')->insertGetId([
        'name' => 'March 2027',
        'starts_on' => '2027-03-01',
        'ends_on' => '2027-03-31',
    ]);
    $this->bank = (int) DB::table('ledger_accounts')->where('code', 'bank')->value('id');
    $this->opening = (int) DB::table('ledger_accounts')->where('code', 'opening_balance')->value('id');
    $this->fitrah = (int) DB::table('ledger_funds')->where('code', 'fitrah')->value('id');
    $this->amil = (int) DB::table('ledger_funds')->where('code', 'amil')->value('id');
    $this->lines = [
        ['fund_id' => $this->fitrah, 'account_id' => $this->bank, 'amount_minor' => 715023],
        ['fund_id' => $this->fitrah, 'account_id' => $this->opening, 'amount_minor' => -715023],
    ];
});

test('a balanced opening journal keeps funds separate in the same bank and posts only once', function () {
    $lines = [...$this->lines,
        ['fund_id' => $this->amil, 'account_id' => $this->bank, 'amount_minor' => 202998],
        ['fund_id' => $this->amil, 'account_id' => $this->opening, 'amount_minor' => -202998],
    ];

    $id = $this->ledger->post('opening:march', $this->period, '2027-03-01', $this->actor, $lines);
    $retry = $this->ledger->post('opening:march', $this->period, '2027-03-01', $this->actor, array_reverse($lines));
    $lines[0]['amount_minor']++;
    $lines[1]['amount_minor']--;

    expect($retry)->toBe($id)
        ->and($this->ledger->balance($this->bank, $this->fitrah))->toBe(715023)
        ->and($this->ledger->balance($this->bank, $this->amil))->toBe(202998)
        ->and($this->ledger->balance($this->bank))->toBe(918021)
        ->and(fn () => $this->ledger->post('opening:march', $this->period, '2027-03-01', $this->actor, $lines))
        ->toThrow(DomainException::class, 'already belongs');

    $this->assertDatabaseCount('ledger_journals', 1)->assertDatabaseCount('ledger_lines', 4);
});

test('posting rejects cross-fund offsets and non-integer amounts', function () {
    $lines = $this->lines;
    $lines[1]['fund_id'] = $this->amil;

    expect(fn () => $this->ledger->post('opening:split', $this->period, '2027-03-01', $this->actor, $lines))
        ->toThrow(DomainException::class, 'within each fund');

    $lines = $this->lines;
    $lines[0]['amount_minor'] = 715023.75;
    $lines[1]['amount_minor'] = -715023.75;

    expect(fn () => $this->ledger->post('opening:fraction', $this->period, '2027-03-01', $this->actor, $lines))
        ->toThrow(DomainException::class, 'integer amount');

    $this->assertDatabaseEmpty('ledger_journals');
});

test('a failed line insert rolls back the header and leaves the source key reusable', function () {
    $lines = $this->lines;
    $lines[1]['account_id'] = 999999;

    expect(fn () => $this->ledger->post('opening:correctable', $this->period, '2027-03-01', $this->actor, $lines))
        ->toThrow(QueryException::class)
        ->and($this->ledger->balance($this->bank))->toBe(0);

    $this->assertDatabaseEmpty('ledger_journals');
    $this->ledger->post('opening:correctable', $this->period, '2027-03-01', $this->actor, $this->lines);

    expect($this->ledger->balance($this->bank))->toBe(715023);
});

test('posting enforces the period date and closure while allowing a retry of a posted journal', function () {
    expect(fn () => $this->ledger->post('opening:early', $this->period, '2027-02-28', $this->actor, $this->lines))
        ->toThrow(DomainException::class, 'selected open period');

    $id = $this->ledger->post('opening:march', $this->period, '2027-03-01', $this->actor, $this->lines);
    DB::table('ledger_periods')->where('id', $this->period)->update(['is_closed' => true]);

    expect(fn () => $this->ledger->post('opening:closed', $this->period, '2027-03-31', $this->actor, $this->lines))
        ->toThrow(DomainException::class, 'selected open period')
        ->and($this->ledger->post('opening:march', $this->period, '2027-03-01', $this->actor, $this->lines))->toBe($id);
});

test('a reversal offsets the original once without changing what was posted', function () {
    $id = $this->ledger->post('opening:march', $this->period, '2027-03-01', $this->actor, $this->lines);
    $reversal = $this->ledger->reverse($id, 'opening:march:reverse', $this->period, '2027-03-02', $this->actor, 'Corrected opening amount');

    expect($this->ledger->reverse($id, 'opening:march:reverse', $this->period, '2027-03-02', $this->actor, 'Corrected opening amount'))
        ->toBe($reversal)
        ->and($this->ledger->balance($this->bank, $this->fitrah))->toBe(0)
        ->and($this->ledger->balance($this->opening, $this->fitrah))->toBe(0)
        ->and(fn () => $this->ledger->reverse($id, 'opening:march:reverse-again', $this->period, '2027-03-02', $this->actor, 'Another attempt'))
        ->toThrow(DomainException::class, 'already been reversed');

    $this->assertDatabaseHas('ledger_lines', ['journal_id' => $id, 'account_id' => $this->bank, 'amount_minor' => 715023])
        ->assertDatabaseHas('ledger_journals', ['id' => $reversal, 'reversal_of_id' => $id, 'posted_by' => $this->actor, 'description' => 'Corrected opening amount'])
        ->assertDatabaseCount('ledger_journals', 2);
});
