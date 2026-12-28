<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('zakat_information', function (Blueprint $table) {
            $table->id();
            $table->json('details');
            $table->boolean('published')->default(false);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('can_manage_zakat_information')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('can_manage_zakat_information');
        });

        Schema::dropIfExists('zakat_information');
    }
};
