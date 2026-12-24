import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { UserMenuContent } from '@/components/user-menu-content';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';

export function NavUser() {
    const { auth } = usePage<SharedData>().props;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="group flex max-w-44 items-center gap-2.5 rounded-full outline-ring max-sm:[&>div]:hidden"
                data-test="sidebar-menu-button"
                aria-label={`Menu akun ${auth.user.name}`}
            >
                <UserInfo user={auth.user} />
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 max-sm:hidden" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="min-w-56"
                align="end"
                sideOffset={12}
            >
                <UserMenuContent user={auth.user} />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
