<?php

namespace App\Http\Controllers;

use App\Models\PurchaseRice;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\RiceSale;
use App\Models\Rice;
use App\Models\Donation;
use App\Models\Fidyah;
use App\Models\Wealth;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $today = Carbon::today();
        $startDate = $request->input('start_date', $today->copy()->subDays(6)->toDateString());
        $endDate = $request->input('end_date', $request->has('start_date') ? $startDate : $today->toDateString());

        $data = [
            'filters' => [
                'today' => $today->toDateString(),
                'start_date' => $startDate,
                'end_date' => $endDate,
            ],
            'riceIncome' => $this->getRice($startDate, $endDate),
            'salesSummary' => $this->getSalesSummary($startDate, $endDate),
            'incomeSummary' => $this->getIncomeSummary($startDate, $endDate),
            'transactionSummary' => $this->getTransactionSummary($startDate, $endDate),
            'purchaseSummary' => $this->getPurchaseSummary($startDate, $endDate),
            'dailyTrends' => $this->getDailyTrends($startDate, $endDate),
        ];

        return Inertia::render('dashboard', $data);
    }

    private function getRice($startDate, $endDate)
    {
        $riceIncome = Rice::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('quantity');

        $riceDonations = Donation::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('quantity');

        $riceFidyah = Fidyah::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('quantity');

        $totalIncome = $riceIncome + $riceDonations + $riceFidyah;

        return [
            'zakat_rice' => $riceIncome,
            'donation_rice' => $riceDonations,
            'fidyah_rice' => $riceFidyah,
            'total_income' => $totalIncome,
        ];
    }

    private function getSalesSummary($startDate, $endDate)
    {
        $riceSales = RiceSale::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->selectRaw('SUM(amount) as total_amount, SUM(quantity) as total_quantity, COUNT(*) as count')
            ->first();

        return [
            'total_amount' => $riceSales->total_amount ?? 0,
            'total_quantity' => $riceSales->total_quantity ?? 0,
            'count' => $riceSales->count ?? 0,
        ];
    }

    private function getIncomeSummary($startDate, $endDate)
    {
        $zakatMall = Wealth::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('amount');

        $infaq = Donation::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('amount');

        $fidyah = Fidyah::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('amount');

        $riceSales = RiceSale::whereHas('transactionDetail.transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->sum('amount');

        return [
            'zakat_mall' => $zakatMall,
            'infaq' => $infaq,
            'fidyah' => $fidyah,
            'rice_sales' => $riceSales,
            'total' => $zakatMall + $infaq + $fidyah + $riceSales,
        ];
    }

    private function getTransactionSummary($startDate, $endDate)
    {
        $transactions = Transaction::whereBetween('date', [$startDate, $endDate])
            ->selectRaw('COUNT(*) as count')
            ->first();

        $transactionDetails = TransactionDetail::whereHas('transaction', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('date', [$startDate, $endDate]);
            })
            ->selectRaw('type, COUNT(*) as count')
            ->groupBy('type')
            ->get()
            ->pluck('count', 'type')
            ->toArray();

        return [
            'total_transactions' => $transactions->count ?? 0,
            'by_type' => $transactionDetails,
        ];
    }

    private function getPurchaseSummary($startDate, $endDate)
    {
        $purchases = PurchaseRice::whereBetween('date', [$startDate, $endDate])
            ->selectRaw('SUM(quantity) as total_quantity, SUM(quantity * price_per_kg) as total_value, COUNT(*) as count')
            ->first();

        return [
            'total_quantity' => $purchases->total_quantity ?? 0,
            'total_value' => $purchases->total_value ?? 0,
            'count' => $purchases->count ?? 0,
        ];
    }

    private function getDailyTrends($startDate, $endDate)
    {
        $totals = Transaction::query()
            ->join('transaction_details as details', 'details.transaction_id', '=', 'transactions.id')
            ->whereNull('details.deleted_at')
            ->leftJoin('rice_sales', 'rice_sales.transaction_detail_id', '=', 'details.id')
            ->leftJoin('wealths', 'wealths.transaction_detail_id', '=', 'details.id')
            ->leftJoin('donations', 'donations.transaction_detail_id', '=', 'details.id')
            ->leftJoin('fidyahs', 'fidyahs.transaction_detail_id', '=', 'details.id')
            ->whereBetween('transactions.date', [$startDate, $endDate])
            ->groupBy('transactions.date')
            ->selectRaw('transactions.date, SUM(rice_sales.amount) as rice_sales_amount,
                SUM(rice_sales.quantity) as rice_sales_quantity, SUM(wealths.amount) as zakat_mall,
                SUM(donations.amount) as infaq, SUM(fidyahs.amount) as fidyah')
            ->get()
            ->keyBy('date');

        $dailyData = [];
        $end = Carbon::parse($endDate);
        for ($day = Carbon::parse($startDate); $day <= $end; $day->addDay()) {
            $date = $day->toDateString();
            $row = $totals->get($date);
            $dailyData[] = [
                'date' => $date,
                'rice_sales_amount' => (float) ($row->rice_sales_amount ?? 0),
                'rice_sales_quantity' => (float) ($row->rice_sales_quantity ?? 0),
                'zakat_mall' => (float) ($row->zakat_mall ?? 0),
                'infaq' => (float) ($row->infaq ?? 0),
                'fidyah' => (float) ($row->fidyah ?? 0),
                'total_income' => ($row->rice_sales_amount ?? 0) + ($row->zakat_mall ?? 0)
                    + ($row->infaq ?? 0) + ($row->fidyah ?? 0),
            ];
        }

        return $dailyData;
    }
}
