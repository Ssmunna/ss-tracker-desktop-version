import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useGetProjectCustomersQuery } from '@/api/endpoints/ongoingTasks';
import type { ProjectCustomer } from '@/api/ongoing-types';
import { useFieldContext } from '@/components/ui/field-context';
import { cn } from '@/lib/utils';

/**
 * Picks the customer who raised an ongoing task from the project's customers. The list is
 * searched on the server (a project can have thousands), and the footer adds a new customer.
 */
export function CustomerSelect({
    projectId,
    scope,
    value,
    selected,
    onChange,
    onAdd,
}: {
    projectId: number;
    scope: 'manage' | 'mine';
    value: number | null;
    /** The chosen customer, kept by the form so its name shows without being in the page. */
    selected: { id: number; name: string } | null;
    onChange: (customer: { id: number; name: string } | null) => void;
    onAdd: () => void;
}) {
    const field = useFieldContext();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState('');
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearch(query.trim()), 250);

        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const close = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
                setQuery('');
            }
        };

        document.addEventListener('pointerdown', close);
        // Inside a scrolling drawer: bring the whole list, with its add button, into view.
        const timer = window.setTimeout(
            () =>
                rootRef.current?.scrollIntoView({
                    block: 'nearest',
                    behavior: 'smooth',
                }),
            50,
        );

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('pointerdown', close);
        };
    }, [open]);

    const { data, isFetching } = useGetProjectCustomersQuery(
        { projectId, scope, search: search || undefined },
        { skip: !open },
    );
    const items: ProjectCustomer[] = data?.items ?? [];
    const total = data?.meta?.total ?? items.length;

    const choose = (customer: ProjectCustomer) => {
        onChange({ id: customer.id, name: customer.name });
        setOpen(false);
        setQuery('');
    };

    return (
        <div ref={rootRef} className="relative">
            <div
                id={field?.id}
                role="combobox"
                aria-expanded={open}
                aria-invalid={field?.invalid || undefined}
                tabIndex={0}
                onClick={() => setOpen((current) => !current)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setOpen((current) => !current);
                    } else if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
                className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm font-medium text-slate-900 transition focus:bg-white focus:ring-2 focus:ring-orange-500 focus:outline-none aria-[invalid=true]:border-red-400 sm:min-h-10"
            >
                {value !== null && selected ? (
                    <span className="truncate">{selected.name}</span>
                ) : (
                    <span className="font-normal text-slate-400">
                        No customer
                    </span>
                )}
                <span className="flex items-center gap-1">
                    {value !== null ? (
                        <button
                            type="button"
                            aria-label="Clear customer"
                            onClick={(event) => {
                                event.stopPropagation();
                                onChange(null);
                            }}
                            className="grid size-5 place-items-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        >
                            <X className="size-3.5" />
                        </button>
                    ) : null}
                    <ChevronDown className="size-4 text-slate-400" />
                </span>
            </div>
            {open ? (
                <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-200/90 bg-surface p-1 shadow-float">
                    <div className="relative border-b border-slate-100 p-1 pb-1.5">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            autoFocus
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search name, company, email or phone"
                            aria-label="Search customers"
                            autoComplete="off"
                            className="h-9 w-full rounded-lg bg-slate-50 pr-3 pl-8 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500/50"
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();

                                    if (items[0]) {
                                        choose(items[0]);
                                    }
                                } else if (event.key === 'Escape') {
                                    setOpen(false);
                                }
                            }}
                        />
                    </div>
                    <div className="max-h-56 overflow-y-auto">
                        {items.length === 0 ? (
                            <p className="px-3 py-3 text-center text-sm text-slate-500">
                                {isFetching ? 'Searching…' : 'No customers yet'}
                            </p>
                        ) : null}
                        {items.map((customer) => (
                            <button
                                key={customer.id}
                                type="button"
                                role="option"
                                aria-selected={customer.id === value}
                                onClick={() => choose(customer)}
                                className={cn(
                                    'relative flex min-h-11 w-full cursor-pointer flex-col justify-center rounded-lg py-1.5 pr-8 pl-3 text-left text-sm hover:bg-brand-50 sm:min-h-10',
                                    customer.id === value && 'text-brand-600',
                                )}
                            >
                                <span className="font-medium">
                                    {customer.name}
                                </span>
                                {customer.company_name || customer.email ? (
                                    <span className="truncate text-xs font-normal text-slate-500">
                                        {[customer.company_name, customer.email]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </span>
                                ) : null}
                                {customer.id === value ? (
                                    <Check className="absolute right-2.5 size-4" />
                                ) : null}
                            </button>
                        ))}
                        {total > items.length ? (
                            <p className="px-3 py-2 text-center text-xs text-slate-400">
                                Showing {items.length} of {total}. Type to
                                narrow the list.
                            </p>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            onAdd();
                        }}
                        className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 text-sm font-semibold text-brand-600 hover:bg-brand-50 sm:min-h-10"
                    >
                        <Plus className="size-4" />
                        Add new customer
                    </button>
                </div>
            ) : null}
        </div>
    );
}
