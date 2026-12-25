<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('zakat_pre_registrations', function (Blueprint $table) {
            $table->id();
            $table->string('registration_code', 32)->unique();
            $table->string('access_token', 64)->unique();
            $table->string('status', 20)->default('pending')->index();

            $table->string('customer');
            $table->string('address')->nullable();
            $table->string('wa_number', 30)->nullable()->index();

            $table->unsignedSmallInteger('family_count')->default(1);
            $table->json('family_members');

            $table->string('fitrah_method', 20);
            $table->foreignId('rice_item_id')->nullable()->constrained('rice_items')->nullOnDelete();
            $table->string('rice_option_name')->nullable();
            $table->decimal('rice_price_per_kg', 12, 2)->nullable();
            $table->decimal('rice_kg_per_person', 8, 2)->default(2.50);

            $table->json('items');
            $table->decimal('estimated_money', 14, 2)->default(0);
            $table->decimal('estimated_rice_kg', 10, 2)->default(0);
            $table->decimal('estimated_purchase_rice_kg', 10, 2)->default(0);
            $table->text('notes')->nullable();

            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();

            $table->foreignId('converted_transaction_id')->nullable()->unique()->constrained('transactions')->nullOnDelete();
            $table->foreignId('converted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('converted_at')->nullable();

            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancellation_reason')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('zakat_pre_registrations');
    }
};
