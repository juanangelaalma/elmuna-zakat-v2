<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('purchase_rice_allocations', function (Blueprint $table) {
            // Keep the full range of the old signed integer column while adding two decimal places.
            $table->decimal('quantity', 12, 2)->change();
        });
    }

    public function down(): void
    {
        if (DB::table('purchase_rice_allocations')->whereRaw('quantity <> ROUND(quantity, 0)')
            ->orWhereNotBetween('quantity', [-2147483648, 2147483647])->exists()) {
            throw new RuntimeException('Rolling back rice allocation precision would change stored quantities.');
        }

        Schema::table('purchase_rice_allocations', function (Blueprint $table) {
            $table->integer('quantity')->change();
        });
    }
};
