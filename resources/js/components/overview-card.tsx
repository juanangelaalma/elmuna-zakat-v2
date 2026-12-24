import { type LucideIcon } from 'lucide-react';

interface OverviewCardProps {
    title: string;
    value: string;
    subtitle: string;
    icon: LucideIcon;
    gradient: string;
    iconBg: string;
}

export function OverviewCard({
    title,
    value,
    subtitle,
    icon: Icon,
    gradient,
    iconBg,
}: OverviewCardProps) {
    return (
        <div className="admin-panel relative isolate overflow-hidden p-5">
            <div
                className={`absolute inset-0 -z-10 bg-gradient-to-bl opacity-30 ${gradient}`}
            />
            <div className="flex items-center gap-2 text-sm font-medium">
                <span
                    className={`grid size-8 shrink-0 place-items-center rounded-xl text-white ${iconBg}`}
                >
                    <Icon className="size-4" />
                </span>
                {title}
            </div>
            <h3 className="mt-4 text-2xl font-bold tracking-tight wrap-anywhere">
                {value}
            </h3>
            {subtitle && (
                <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
            )}
        </div>
    );
}
