import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { navigation } from '@/lib/admin-navigation';
import { transactionCreate, transactions } from '@/routes';
import { Link, usePage } from '@inertiajs/react';

export function NavMain({
    items,
    title,
}: {
    items: (typeof navigation)[number]['items'];
    title?: string;
}) {
    const path = usePage().url.split('?')[0];
    return (
        <SidebarGroup className="px-4 py-0">
            {title && (
                <SidebarGroupLabel className="mb-1 px-3 text-xs font-medium text-muted-foreground group-data-[collapsible=icon]:hidden">
                    {title}
                </SidebarGroupLabel>
            )}
            <SidebarMenu className="gap-1">
                {items.map(({ title, href, icon: Icon }) => {
                    const active =
                        path === href ||
                        path.startsWith(href + '/') ||
                        (href === transactions().url &&
                            (path === transactionCreate().url ||
                                /^\/transactions\/\d+$/.test(path)));
                    return (
                        <SidebarMenuItem key={href}>
                            <SidebarMenuButton
                                asChild
                                isActive={active}
                                tooltip={title}
                                className="admin-nav-link"
                            >
                                <Link
                                    href={href}
                                    aria-label={title}
                                    aria-current={active ? 'page' : undefined}
                                    prefetch
                                >
                                    <Icon strokeWidth={1.8} />
                                    <span className="group-data-[collapsible=icon]:hidden">
                                        {title}
                                    </span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </SidebarGroup>
    );
}
