<?php

namespace App\Http\Requests;

use App\Constants\TransactionItemType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreRegistrationConvertRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'date' => ['nullable', 'date'],
            'customer' => ['nullable', 'string', 'max:150'],
            'address' => ['nullable', 'string', 'max:255'],
            'wa_number' => ['nullable', 'string', 'max:25'],
            'officer_name' => ['nullable', 'string', 'max:150'],
            'items' => ['nullable', 'array', 'min:1'],
            'items.*.customer' => ['required_with:items', 'string', 'max:150'],
            'items.*.item_type' => ['required_with:items', Rule::in([
                TransactionItemType::RICE_SALES,
                TransactionItemType::RICE,
                TransactionItemType::DONATION,
                TransactionItemType::FIDYAH,
                TransactionItemType::WEALTH,
            ])],
            'items.*.detail' => ['required_with:items', 'array'],
        ];
    }
}
