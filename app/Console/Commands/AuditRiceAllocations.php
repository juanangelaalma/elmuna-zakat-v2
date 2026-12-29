<?php

namespace App\Console\Commands;

use App\Constants\TransactionItemType;
use Illuminate\Console\Command;
use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Console\Output\OutputInterface;

class AuditRiceAllocations extends Command
{
    protected $signature = 'rice:allocation-audit {--connection= : Database connection for an approved read-only snapshot or replica}';

    protected $description = 'Report historical rice sale and purchase batch discrepancies as JSON without changing records';

    public function handle(): int
    {
        $connection = $this->option('connection');
        if ($connection === null || trim($connection) === '') {
            $this->error('Specify --connection for an approved read-only snapshot or replica.');

            return self::INVALID;
        }

        $db = DB::connection($connection);

        $sales = $db->table('transaction_details as detail')
            ->join('transactions as txn', 'txn.id', '=', 'detail.transaction_id')
            ->leftJoin('rice_sales as sale', 'sale.transaction_detail_id', '=', 'detail.id')
            ->leftJoinSub($this->allocationTotals($db, 'rice_sales_id'), 'allocation', 'allocation.rice_sales_id', '=', 'sale.id')
            ->where('detail.type', TransactionItemType::RICE_SALES)
            ->selectRaw("'sale' as kind, detail.id as record_id, txn.id as transaction_id, sale.id as sale_id,
                NULL as rice_item_id, txn.date as activity_date, txn.deleted_at as transaction_deleted_at,
                detail.deleted_at as detail_deleted_at, sale.quantity as expected_quantity,
                allocation.quantity as allocated_quantity, allocation.row_count, allocation.non_positive_count, allocation.last_id");

        $batches = $db->table('purchase_rices as purchase')
            ->leftJoinSub($this->allocationTotals($db, 'purchase_rice_id'), 'allocation', 'allocation.purchase_rice_id', '=', 'purchase.id')
            ->selectRaw("'batch' as kind, purchase.id as record_id, NULL as transaction_id, NULL as sale_id,
                purchase.rice_item_id, purchase.date as activity_date, NULL as transaction_deleted_at,
                NULL as detail_deleted_at, purchase.quantity as expected_quantity,
                allocation.quantity as allocated_quantity, allocation.row_count, allocation.non_positive_count, allocation.last_id");

        // Read both views in one statement so they describe the same database snapshot.
        $rows = $db->query()->fromSub($sales->unionAll($batches), 'audit')->orderBy('kind')->orderBy('record_id')->orderBy('sale_id');
        $report = [
            'audit_started_at' => now('Asia/Jakarta')->toIso8601String(),
            'database_connection' => $connection,
            'quantity_unit' => 'hundredths_of_a_kg',
            'scope' => 'All recorded rice sale details and purchase batches in the snapshot. Matching totals do not verify batch provenance or cost.',
            'summary' => [
                'sale_rows_scanned' => 0,
                'batches_scanned' => 0,
                'last_rice_transaction_id' => null,
                'last_purchase_rice_id' => null,
                'last_allocation_id' => null,
            ],
            'sales_on_hold' => [],
            'batches_on_hold' => [],
        ];

        foreach ($rows->cursor() as $row) {
            $expected = $row->expected_quantity === null ? null : (int) round($row->expected_quantity * 100);
            $allocated = (int) round(($row->allocated_quantity ?? 0) * 100);
            $issues = (int) $row->non_positive_count > 0 ? ['non_positive_allocation'] : [];

            if ($row->kind === 'batch') {
                $report['summary']['batches_scanned']++;
                $report['summary']['last_purchase_rice_id'] = (int) $row->record_id;
                if ($row->last_id !== null) {
                    $report['summary']['last_allocation_id'] = max((int) $row->last_id, $report['summary']['last_allocation_id']);
                }
                $remaining = $expected - $allocated;
                if ($remaining < 0) {
                    $issues[] = 'negative_batch_stock';
                }
                if ($issues !== []) {
                    $report['batches_on_hold'][] = [
                        'purchase_rice_id' => (int) $row->record_id,
                        'rice_item_id' => (int) $row->rice_item_id,
                        'purchase_date' => $row->activity_date,
                        'purchased' => $expected,
                        'allocated' => $allocated,
                        'remaining' => $remaining,
                        'issues' => $issues,
                    ];
                }

                continue;
            }

            $report['summary']['sale_rows_scanned']++;
            $report['summary']['last_rice_transaction_id'] = max((int) $row->transaction_id, $report['summary']['last_rice_transaction_id']);
            $active = $row->transaction_deleted_at === null && $row->detail_deleted_at === null;
            $difference = $expected === null ? null : $allocated - $expected;

            if (! $active) {
                $issues[] = 'inactive_rice_sale_detail';
            } elseif ($row->sale_id === null) {
                $issues[] = 'missing_rice_sale';
            } elseif ((int) $row->row_count === 0) {
                $issues[] = 'missing_allocations';
            } elseif ($difference !== 0) {
                $issues[] = $difference > 0 ? 'over_allocated' : 'under_allocated';
            }

            if ($issues !== []) {
                $report['sales_on_hold'][] = [
                    'transaction_id' => (int) $row->transaction_id,
                    'transaction_detail_id' => (int) $row->record_id,
                    'rice_sale_id' => $row->sale_id === null ? null : (int) $row->sale_id,
                    'transaction_date' => $row->activity_date,
                    'transaction_deleted_at' => $row->transaction_deleted_at,
                    'detail_deleted_at' => $row->detail_deleted_at,
                    'sold' => $expected,
                    'allocated' => $allocated,
                    'allocated_minus_sold' => $difference,
                    'issues' => $issues,
                ];
            }
        }

        $this->output->writeln(json_encode($report, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR), OutputInterface::OUTPUT_RAW);

        return self::SUCCESS;
    }

    private function allocationTotals(Connection $db, string $groupBy): Builder
    {
        return $db->table('purchase_rice_allocations')
            ->select($groupBy)
            ->selectRaw('SUM(quantity) as quantity, COUNT(*) as row_count, MAX(id) as last_id,
                SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END) as non_positive_count')
            ->groupBy($groupBy);
    }
}
