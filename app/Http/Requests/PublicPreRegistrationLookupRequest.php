<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PublicPreRegistrationLookupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'registration_code' => ['required', 'string', 'max:100'],
            'verifier' => ['required', 'string', 'max:150'],
        ];
    }

    public function messages(): array
    {
        return [
            'registration_code.required' => 'Masukkan kode pra-pendaftaran Anda.',
            'verifier.required' => 'Masukkan 4 digit terakhir nomor WhatsApp atau nama terdaftar untuk verifikasi.',
        ];
    }
}
