import {
    dashboard,
    defaultValue,
    purchaseCreate,
    purchases,
    riceItems,
    transactionCreate,
    transactions,
} from '@/routes';
import {
    donations,
    fidyahs,
    rice,
    riceSales,
    trash,
    waManagement,
    wealths,
} from '@/routes/transactions';
import {
    ArrowLeftRight,
    Boxes,
    Coins,
    HandCoins,
    HandHeart,
    LayoutGrid,
    MessageCircle,
    PackageOpen,
    Plus,
    QrCode,
    ReceiptText,
    Settings2,
    ShoppingBag,
    ShoppingCart,
    Soup,
    Trash2,
    Wheat,
} from 'lucide-react';

export const navigation = [
    {
        title: 'Menu utama',
        items: [
            { title: 'Dashboard', href: dashboard().url, icon: LayoutGrid },
            {
                title: 'Pra-Pendaftaran',
                href: '/pre-registrations',
                icon: QrCode,
            },
            { title: 'Transaksi', href: transactions().url, icon: ReceiptText },
            { title: 'Pembelian', href: purchases().url, icon: ShoppingCart },
            {
                title: 'Serah Terima',
                href: '/shift-handovers',
                icon: ArrowLeftRight,
            },
        ],
    },
    {
        title: 'Kategori transaksi',
        items: [
            { title: 'Zakat Fitrah', href: rice().url, icon: Wheat },
            { title: 'Zakat Mal', href: wealths().url, icon: Coins },
            { title: 'Infak/Sedekah', href: donations().url, icon: HandHeart },
            { title: 'Fidyah', href: fidyahs().url, icon: Soup },
            {
                title: 'Penjualan Beras',
                href: riceSales().url,
                icon: ShoppingBag,
            },
        ],
    },
    {
        title: 'Pengelolaan',
        items: [
            { title: 'Jenis Beras', href: riceItems().url, icon: Boxes },
            {
                title: 'Manajemen WA',
                href: waManagement().url,
                icon: MessageCircle,
            },
            { title: 'Sampah Transaksi', href: trash().url, icon: Trash2 },
        ],
    },
];
export const settings = {
    title: 'Pengaturan Nilai',
    href: defaultValue().url,
    icon: Settings2,
};
export const shortcuts = [
    { title: 'Transaksi Baru', href: transactionCreate().url, icon: Plus },
    { title: 'Pembelian Baru', href: purchaseCreate().url, icon: PackageOpen },
    {
        title: 'Serah Terima Baru',
        href: '/shift-handovers/create',
        icon: HandCoins,
    },
    ...navigation.flatMap((group) => group.items),
    settings,
];
