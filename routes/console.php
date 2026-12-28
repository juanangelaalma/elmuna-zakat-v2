<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('zakat-information:editor {email} {--revoke}', function () {
    $user = User::where('email', $this->argument('email'))->first();

    if (! $user) {
        $this->error('No account found for this email.');

        return 1;
    }

    $user->can_manage_zakat_information = ! $this->option('revoke');
    $user->save();

    $this->info($user->can_manage_zakat_information ? 'Publishing access granted.' : 'Publishing access revoked.');

    return 0;
})->purpose('Grant or revoke permission to publish Ramadan zakat information');
