import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { dashboard } from '@/routes';
import { router } from '@inertiajs/react';
import { format, parseISO, subDays } from 'date-fns';
import { id } from 'date-fns/locale';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export type Period = { today: string; start_date: string; end_date: string };

export function PeriodPicker({ today, start_date, end_date }: Period) {
    const [open, setOpen] = useState(false);
    const [start, setStart] = useState(start_date);
    const [end, setEnd] = useState(end_date);
    const presets = [1, 7, 30].map((days) => ({
        label: days === 1 ? 'Hari ini' : `${days} hari terakhir`,
        date: format(subDays(parseISO(today), days - 1), 'yyyy-MM-dd'),
    }));
    const active = presets.find(
        (item) => item.date === start_date && end_date === today,
    );
    const dates =
        start_date === end_date ? [start_date] : [start_date, end_date];
    const range = dates
        .map((date) => format(parseISO(date), 'd MMM yyyy', { locale: id }))
        .join(' – ');
    function apply(from: string, to: string) {
        setOpen(false);
        router.get(
            dashboard().url,
            { start_date: from, end_date: to },
            { preserveState: true, preserveScroll: true },
        );
    }
    return (
        <Popover
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                setStart(start_date);
                setEnd(end_date);
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className="group gap-2 bg-card text-[13px]"
                >
                    <CalendarDays className="text-muted-foreground" />
                    {active?.label ?? range}
                    <ChevronDown className="text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 max-w-[92vw] p-3">
                {presets.map((item) => (
                    <button
                        key={item.date}
                        onClick={() => apply(item.date, today)}
                        aria-pressed={active === item}
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted aria-pressed:bg-accent aria-pressed:text-primary"
                    >
                        {item.label}
                    </button>
                ))}
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        apply(start, end);
                    }}
                    className="mt-3 grid gap-3 border-t pt-3 text-sm"
                >
                    <label className="grid gap-1">
                        Dari tanggal
                        <input
                            type="date"
                            required
                            value={start}
                            onChange={(event) => setStart(event.target.value)}
                            className="rounded-lg border p-2"
                        />
                    </label>
                    <label className="grid gap-1">
                        Sampai tanggal
                        <input
                            type="date"
                            required
                            min={start}
                            value={end}
                            onChange={(event) => setEnd(event.target.value)}
                            className="rounded-lg border p-2"
                        />
                    </label>
                    {start && end && start > end && (
                        <p role="alert" className="text-destructive">
                            Tanggal akhir mendahului tanggal awal.
                        </p>
                    )}
                    <Button disabled={!start || !end || start > end}>
                        Terapkan
                    </Button>
                </form>
            </PopoverContent>
        </Popover>
    );
}
