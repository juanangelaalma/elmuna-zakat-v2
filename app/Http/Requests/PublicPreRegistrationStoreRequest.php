<?php

namespace App\Http\Requests;

use App\Constants\TransactionItemType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PublicPreRegistrationStoreRequest extends FormRequest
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
            'wa_number' => ['nullable', 'string', 'min:8', 'max:25'],
            'family_count' => ['required', 'integer', 'min:1', 'max:25'],
            'family_members' => ['nullable', 'array', 'max:25'],
            'family_members.*' => ['nullable', 'string', 'max:150'],
            'fitrah_method' => ['required', Rule::in([
                TransactionItemType::RICE_SALES,
                TransactionItemType::RICE,
            ])],
            'rice_item_id' => ['nullable', 'integer', 'exists:rice_items,id'],
            'notes' => ['nullable', 'string', 'max:500'],
            'additional_items' => ['nullable', 'array', 'max:20'],
            'additional_items.*.customer' => ['nullable', 'string', 'max:150'],
            'additional_items.*.item_type' => ['required', Rule::in([
                TransactionItemType::DONATION,
                TransactionItemType::FIDYAH,
                TransactionItemType::WEALTH,
            ])],
            'additional_items.*.detail' => ['required', 'array'],
            'additional_items.*.detail.donation_type' => ['nullable', Rule::in(['money', 'rice'])],
            'additional_items.*.detail.fidyah_type' => ['nullable', Rule::in(['money', 'rice'])],
            'additional_items.*.detail.day_count' => ['nullable', 'integer', 'min:1', 'max:365'],
            'additional_items.*.detail.amount' => ['nullable', 'numeric', 'min:0', 'max:1000000000'],
            'additional_items.*.detail.quantity' => ['nullable', 'numeric', 'min:0', 'max:10000'],
        ];
    }

    public function messages(): array
    {
        return [
            'customer.required' => 'Nama kepala keluarga / muzakki wajib diisi.',
            'wa_number.min' => 'Nomor WhatsApp minimal 8 digit.',
            'family_count.min' => 'Jumlah jiwa minimal 1 orang.',
            'family_count.max' => 'Jumlah jiwa maksimal 25 orang per pendaftaran.',
            'fitrah_method.in' => 'Pilih metode zakat fitrah yang valid.',
        ];
    }
}
