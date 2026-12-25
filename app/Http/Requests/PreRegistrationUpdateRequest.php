<?php

namespace App\Http\Requests;

use App\Constants\TransactionItemType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreRegistrationUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer' => ['required', 'string', 'max:150'],
            'address' => ['nullable', 'string', 'max:255'],
            'wa_number' => ['nullable', 'string', 'max:25'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.customer' => ['required', 'string', 'max:150'],
            'items.*.item_type' => ['required', Rule::in([
                TransactionItemType::RICE_SALES,
                TransactionItemType::RICE,
                TransactionItemType::DONATION,
                TransactionItemType::FIDYAH,
                TransactionItemType::WEALTH,
            ])],
            'items.*.detail' => ['required', 'array'],
        ];
    }
}
