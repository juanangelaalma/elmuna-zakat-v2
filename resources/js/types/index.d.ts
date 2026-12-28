import {
    FIDYAH_ID,
    INFAQ_ID,
    RICE_SALES_ID,
    ZAKAT_MALL_ID,
    ZAKAT_RICE_ID,
} from '@/lib/constant';
import { InertiaLinkProps } from '@inertiajs/react';
import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href?: NonNullable<InertiaLinkProps['href']>; // Make href optional for parent items
    icon?: LucideIcon | null;
    isActive?: boolean;
    children?: NavItem[]; // Add children property
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    sidebarOpen: boolean;
    defaultValue: DefaultValue;
    config: Record<string, unknown>;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    can_manage_zakat_information?: boolean;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export interface RiceSalesItem {
    quantity: number;
    amount: number | null;
}

export interface RiceItem {
    quantity: number;
}

export interface DonationItem {
    donation_type: string;
    amount: number | null;
    quantity: number | null;
}

export interface FidyahItem {
    fidyah_type: string;
    amount: number | null;
    quantity: number | null;
    day_count: number | null;
}

export interface WealthItem {
    amount: number;
}

export interface TransactionItem {
    customer: string;
    item_type:
    | RICE_SALES_ID
    | ZAKAT_RICE_ID
    | INFAQ_ID
    | FIDYAH_ID
    | ZAKAT_MALL_ID;
    detail: RiceItem | RiceSalesItem | DonationItem | FidyahItem | WealthItem;
}

export interface DefaultValue {
    rice_sales_quantity: number;
    rice_sales_amount: number;
    rice_quantity: number;
    fidyah_quantity: number;
    fidyah_amount: number;
    unit: string;
    beneficiary_rice_kg: number;
}

export type PreRegistrationStatusValue =
    | 'pending'
    | 'verified'
    | 'converted'
    | 'cancelled';

export interface RiceOption {
    rice_item_id: number;
    name: string;
    unit: string;
    available_kg: number;
    price_per_kg: number;
    kg_per_person: number;
    price_per_person: number;
}

export interface PreRegistrationCalculatorConfig {
    defaults: {
        rice_sales_quantity: number;
        rice_sales_amount: number;
        rice_quantity: number;
        fidyah_quantity: number;
        fidyah_amount: number;
        unit: string;
    };
    rice_options: RiceOption[];
    total_visible_stock_kg: number;
}

export interface PublicPreRegistrationTicket {
    registration_code: string;
    status: PreRegistrationStatusValue;
    status_label: string;
    customer: string;
    address: string | null;
    wa_number_masked: string | null;
    has_wa_number: boolean;
    family_count: number;
    family_members: string[];
    fitrah_method: 'RICE_SALES' | 'RICE';
    rice_option_name: string | null;
    rice_price_per_kg: number | null;
    rice_kg_per_person: number;
    items: TransactionItem[];
    estimated_money: number;
    estimated_rice_kg: number;
    estimated_purchase_rice_kg: number;
    notes: string | null;
    created_at: string | null;
    verified_at: string | null;
    converted_at: string | null;
    cancelled_at: string | null;
    cancellation_reason: string | null;
    transaction_number: string | null;
    receipt_url: string | null;
    qr_payload: string;
    ticket_url: string;
}

export interface AdminPreRegistration {
    id: number;
    registration_code: string;
    status: PreRegistrationStatusValue;
    status_label: string;
    customer: string;
    address: string | null;
    wa_number: string | null;
    family_count: number;
    family_members: string[];
    fitrah_method: 'RICE_SALES' | 'RICE';
    rice_item_id: number | null;
    rice_option_name: string | null;
    rice_price_per_kg: number | null;
    rice_kg_per_person: number;
    items: TransactionItem[];
    estimated_money: number;
    estimated_rice_kg: number;
    estimated_purchase_rice_kg: number;
    notes: string | null;
    verified_by_name: string | null;
    verified_at: string | null;
    converted_transaction_id: number | null;
    converted_transaction_number: string | null;
    converted_by_name: string | null;
    converted_at: string | null;
    cancelled_by_name: string | null;
    cancelled_at: string | null;
    cancellation_reason: string | null;
    created_at: string | null;
    can_verify: boolean;
    can_convert: boolean;
    can_cancel: boolean;
    public_ticket_url: string;
}
