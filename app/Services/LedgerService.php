<?php

declare(strict_types=1);

namespace App\Services;

use DomainException;
use Illuminate\Support\Facades\DB;

class LedgerService
{
    /**
     * Amounts are integer hundredths of an IDR: positive debits, negative credits.
     * Opening balances use the same posting path, with an opening balance offset.
     *
     * @param  list<array{fund_id: int, account_id: int, amount_minor: int}>  $lines
     */
    public function post(string $sourceKey, int $periodId, string $effectiveOn, int $actorId, array $lines, ?string $description = null): int
    {
        return $this->record($sourceKey, $periodId, $effectiveOn, $actorId, $lines, $description, null);
    }

    public function reverse(int $journalId, string $sourceKey, int $periodId, string $effectiveOn, int $actorId, string $reason): int
    {
        $original = DB::table('ledger_journals')->useWritePdo()->find($journalId);

        if ($original === null || $original->reversal_of_id !== null || $effectiveOn < $original->effective_on || trim($reason) === '') {
            throw new DomainException('A reversal requires an original journal, a date on or after its date, and a reason.');
        }

        $lines = array_map(fn ($line) => array_replace($line, ['amount_minor' => -$line['amount_minor']]), $this->journalLines($journalId));

        return $this->record($sourceKey, $periodId, $effectiveOn, $actorId, $lines, trim($reason), $journalId);
    }

    /** Return the debit-minus-credit balance across all posted journals. */
    public function balance(int $accountId, ?int $fundId = null): int
    {
        $balance = DB::table('ledger_lines')->useWritePdo()->where('account_id', $accountId)
            ->when($fundId !== null, fn ($query) => $query->where('fund_id', $fundId))
            ->sum('amount_minor');

        $amount = filter_var($balance, FILTER_VALIDATE_INT);
        if ($amount === false) {
            throw new DomainException('The account balance exceeds the integer range.');
        }

        return $amount;
    }

    private function record(string $sourceKey, int $periodId, string $effectiveOn, int $actorId, array $lines, ?string $description, ?int $reversalOfId): int
    {
        if (! preg_match('/\A[a-z0-9][a-z0-9:._-]{0,190}\z/', $sourceKey)) {
            throw new DomainException('Supply a lowercase, stable source key for the posting event.');
        }

        if (! preg_match('/\A(\d{4})-(\d{2})-(\d{2})\z/', $effectiveOn, $date) || ! checkdate((int) $date[2], (int) $date[3], (int) $date[1])) {
            throw new DomainException('Supply a valid journal date in YYYY-MM-DD format.');
        }

        $lines = $this->balancedLines($lines);

        return DB::transaction(function () use ($sourceKey, $periodId, $effectiveOn, $actorId, $lines, $description, $reversalOfId) {
            // SQLite has no row locks. Take the write lock before reading the ledger snapshot.
            if (DB::connection()->getDriverName() === 'sqlite') {
                DB::table('ledger_periods')->where('id', $periodId)->update(['is_closed' => DB::raw('is_closed')]);
            }

            $period = DB::table('ledger_periods')->lockForUpdate()->find($periodId);
            if ($reversalOfId !== null) {
                DB::table('ledger_journals')->lockForUpdate()->find($reversalOfId);
            }

            $existing = DB::table('ledger_journals')->where('source_key', $sourceKey)->lockForUpdate()->first();

            if ($existing !== null) {
                if ((int) $existing->period_id !== $periodId || $existing->effective_on !== $effectiveOn
                    || (int) $existing->posted_by !== $actorId || $existing->description !== $description
                    || ($existing->reversal_of_id === null ? null : (int) $existing->reversal_of_id) !== $reversalOfId
                    || $this->journalLines((int) $existing->id) !== $lines) {
                    throw new DomainException('This source key already belongs to a different posting.');
                }

                return (int) $existing->id;
            }

            if ($period === null || $period->is_closed || $effectiveOn < $period->starts_on || $effectiveOn > $period->ends_on) {
                throw new DomainException('The journal date must be in the selected open period.');
            }

            if ($reversalOfId !== null && DB::table('ledger_journals')->where('reversal_of_id', $reversalOfId)->lockForUpdate()->first(['id']) !== null) {
                throw new DomainException('This journal has already been reversed.');
            }

            $id = DB::table('ledger_journals')->insertGetId([
                'source_key' => $sourceKey,
                'period_id' => $periodId,
                'effective_on' => $effectiveOn,
                'posted_by' => $actorId,
                'reversal_of_id' => $reversalOfId,
                'description' => $description,
                'posted_at' => now(),
            ]);

            DB::table('ledger_lines')->insert(array_map(fn ($line) => $line + ['journal_id' => $id], $lines));

            return $id;
        }, 5);
    }

    private function balancedLines(array $lines): array
    {
        if (count($lines) < 2) {
            throw new DomainException('A journal needs at least two lines.');
        }

        $totals = [];
        $normalized = [];
        foreach ($lines as $line) {
            $fund = $line['fund_id'] ?? null;
            $account = $line['account_id'] ?? null;
            $amount = $line['amount_minor'] ?? null;

            if (! is_int($fund) || $fund < 1 || ! is_int($account) || $account < 1 || ! is_int($amount) || $amount === 0 || $amount === PHP_INT_MIN) {
                throw new DomainException('Each journal line needs a fund, an account, and a nonzero integer amount.');
            }

            $side = $amount > 0 ? 'debit' : 'credit';
            $total = ($totals[$fund][$side] ?? 0) + abs($amount);
            if (! is_int($total)) {
                throw new DomainException('The journal amount exceeds the integer range.');
            }

            $totals[$fund][$side] = $total;
            $normalized[] = ['fund_id' => $fund, 'account_id' => $account, 'amount_minor' => $amount];
        }

        foreach ($totals as $total) {
            if (($total['debit'] ?? 0) !== ($total['credit'] ?? 0)) {
                throw new DomainException('Debits and credits must balance within each fund.');
            }
        }

        sort($normalized);

        return $normalized;
    }

    private function journalLines(int $journalId): array
    {
        // Read current lines even if the caller opened an outer transaction with an older snapshot.
        return DB::table('ledger_lines')->sharedLock()->where('journal_id', $journalId)
            ->orderBy('fund_id')->orderBy('account_id')->orderBy('amount_minor')->get()
            ->map(fn ($line) => ['fund_id' => (int) $line->fund_id, 'account_id' => (int) $line->account_id, 'amount_minor' => (int) $line->amount_minor])
            ->all();
    }
}
