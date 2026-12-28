export const serviceFields = [
    {
        key: 'schedule',
        label: 'Jadwal penerimaan',
        hint: 'Tanggal dan jam layanan (WIB).',
        max: 1000,
    },
    {
        key: 'location',
        label: 'Lokasi',
        hint: 'Alamat masjid dan petunjuk menuju pos penerimaan.',
        max: 1000,
    },
    {
        key: 'contact',
        label: 'Kontak amil',
        hint: 'Nama kontak dan nomor layanan yang boleh ditampilkan.',
        max: 500,
    },
    {
        key: 'payment_methods',
        label: 'Cara pembayaran',
        hint: 'Metode pembayaran yang diterima dan petunjuknya.',
        max: 1000,
    },
] as const;

export const guidanceFields = [
    {
        key: 'requirements',
        label: 'Jenis dan ketentuan zakat',
        hint: 'Jenis zakat yang diterima, syarat, dan yang perlu dibawa.',
        max: 4000,
    },
    {
        key: 'faq',
        label: 'Pertanyaan umum',
        hint: 'Tulis pertanyaan dan jawabannya. Pisahkan setiap pasangan dengan baris kosong.',
        max: 4000,
    },
] as const;

export type ServiceDetails = Partial<
    Record<
        (typeof serviceFields | typeof guidanceFields)[number]['key'],
        string | null
    >
>;
