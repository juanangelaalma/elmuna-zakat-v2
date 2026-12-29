<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class LedgerSeeder extends Seeder
{
    public function run(): void
    {
        // Keep local names and account types if Finance has already configured them.
        DB::table('ledger_accounts')->upsert([
            ['code' => 'cash', 'name' => 'Kas', 'type' => 'asset'],
            ['code' => 'bank', 'name' => 'Bank', 'type' => 'asset'],
            ['code' => 'opening_balance', 'name' => 'Saldo Awal', 'type' => 'equity'],
        ], ['code'], ['code']);

        DB::table('ledger_funds')->upsert([
            ['code' => 'fitrah', 'name' => 'Zakat Fitrah'],
            ['code' => 'maal', 'name' => 'Zakat Maal'],
            ['code' => 'fidyah', 'name' => 'Fidyah'],
            ['code' => 'infaq_restricted', 'name' => 'Infak Terikat'],
            ['code' => 'infaq_unrestricted', 'name' => 'Infak Tidak Terikat'],
            ['code' => 'amil', 'name' => 'Amil / Operasional'],
        ], ['code'], ['code']);
    }
}
