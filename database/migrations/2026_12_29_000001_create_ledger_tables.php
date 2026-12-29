<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ledger_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('name');
            $table->enum('type', ['asset', 'liability', 'equity', 'income', 'expense']);
        });

        Schema::create('ledger_funds', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('name');
        });

        Schema::create('ledger_periods', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->date('starts_on');
            $table->date('ends_on');
            $table->boolean('is_closed')->default(false);
            $table->unique(['starts_on', 'ends_on']);
        });

        Schema::create('ledger_journals', function (Blueprint $table) {
            $table->id();
            $table->string('source_key', 191)->unique();
            $table->foreignId('period_id')->constrained('ledger_periods')->restrictOnDelete();
            $table->date('effective_on');
            $table->foreignId('posted_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('reversal_of_id')->nullable()->unique()->constrained('ledger_journals');
            $table->text('description')->nullable();
            $table->timestamp('posted_at');
        });

        Schema::create('ledger_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('journal_id')->constrained('ledger_journals')->restrictOnDelete();
            $table->foreignId('account_id')->constrained('ledger_accounts')->restrictOnDelete();
            $table->foreignId('fund_id')->constrained('ledger_funds')->restrictOnDelete();
            $table->bigInteger('amount_minor');
            $table->index('journal_id');
            $table->index(['account_id', 'fund_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_lines');
        Schema::dropIfExists('ledger_journals');
        Schema::dropIfExists('ledger_periods');
        Schema::dropIfExists('ledger_funds');
        Schema::dropIfExists('ledger_accounts');
    }
};
