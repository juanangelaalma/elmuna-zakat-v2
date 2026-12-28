<?php

namespace App\Http\Controllers;

use App\Contracts\ZakatPreRegistrationServiceInterface;
use App\Models\ZakatInformation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ZakatInformationController extends Controller
{
    public function show(ZakatPreRegistrationServiceInterface $calculator): Response
    {
        $page = ZakatInformation::where('published', true)->find(ZakatInformation::PAGE_ID);

        return Inertia::render('zakat-information/show', [
            'details' => $page?->details,
            'calculator' => $page ? $calculator->getCalculatorConfig() : null,
        ]);
    }

    public function edit(): Response
    {
        $page = ZakatInformation::find(ZakatInformation::PAGE_ID);

        return Inertia::render('zakat-information/edit', [
            'details' => $page?->details,
            'published' => $page?->published ?? false,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $requiredToPublish = Rule::requiredIf($request->boolean('published'));
        $validated = $request->validate([
            'published' => ['required', 'boolean'],
            'schedule' => [$requiredToPublish, 'nullable', 'string', 'max:1000'],
            'location' => [$requiredToPublish, 'nullable', 'string', 'max:1000'],
            'contact' => [$requiredToPublish, 'nullable', 'string', 'max:500'],
            'payment_methods' => [$requiredToPublish, 'nullable', 'string', 'max:1000'],
            'requirements' => [$requiredToPublish, 'nullable', 'string', 'max:4000'],
            'faq' => [$requiredToPublish, 'nullable', 'string', 'max:4000'],
        ], [
            'required' => 'Kolom ini wajib diisi sebelum diterbitkan.',
        ]);

        $published = $validated['published'];
        unset($validated['published']);

        ZakatInformation::updateOrCreate(
            ['id' => ZakatInformation::PAGE_ID],
            ['details' => $validated, 'published' => $published],
        );

        return to_route('zakat-information.edit');
    }
}
