import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
} from '@/components/ui/sidebar';
import { navigation, settings } from '@/lib/admin-navigation';
import { dashboard } from '@/routes';
import { Link } from '@inertiajs/react';

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="h-[72px] shrink-0 justify-center px-7 group-data-[collapsible=icon]:px-0">
                <Link
                    href={dashboard()}
                    aria-label="ElMuza"
                    className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center"
                    prefetch
                >
                    <AppLogo />
                </Link>
            </SidebarHeader>
            <SidebarContent className="gap-5 py-3 group-data-[collapsible=icon]:overflow-y-auto">
                {navigation.map((group) => (
                    <NavMain key={group.title} {...group} />
                ))}
            </SidebarContent>
            <SidebarFooter className="border-t px-0 py-4">
                <NavMain items={[settings]} />
            </SidebarFooter>
        </Sidebar>
    );
}
