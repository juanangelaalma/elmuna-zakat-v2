<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ZakatInformation extends Model
{
    public const PAGE_ID = 1;

    protected $table = 'zakat_information';

    protected $fillable = ['id', 'details', 'published'];

    protected function casts(): array
    {
        return ['details' => 'array', 'published' => 'boolean'];
    }
}
