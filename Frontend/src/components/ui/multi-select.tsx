import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { useFieldContext } from './field-context';
import type { SelectOption } from './select';

interface MultiSelectProps {
    id?: string;
    value: string[];
    onValueChange: (value: string[]) => void;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

/** A searchable multi select; the chosen options show as removable pills inside the input. */
export function MultiSelect({
    id,
    value,
    onValueChange,
    options,
    placeholder = 'Select',
    disabled,
    className,
}: MultiSelectProps) {
    const field = useFieldContext();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const rootRef = useRef<HTMLDivElement>(null);
    id ??= field?.id;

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

        return () => document.removeEventListener('pointerdown', close);
    }, [open]);

    const needle = query.trim().toLowerCase();
    const shown = needle
        ? options.filter((option) =>
              option.label.toLowerCase().includes(needle),
          )
        : options;
    const chosen = value
        .map((item) => options.find((option) => option.value === item))
        .filter((option): option is SelectOption => option !== undefined);

    const toggle = (item: string) =>
        onValueChange(
            value.includes(item)
                ? value.filter((existing) => existing !== item)
                : [...value, item],
        );

    return (
        <div ref={rootRef} className="relative">
            <div
                id={id}
                role="combobox"
                aria-expanded={open}
                aria-invalid={field?.invalid || undefined}
                aria-describedby={field?.describedBy}
                tabIndex={disabled ? -1 : 0}
                onClick={() => !disabled && setOpen((current) => !current)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setOpen((current) => !current);
                    } else if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
                className={cn(
                    'flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm font-medium text-slate-900 transition focus:bg-white focus:ring-2 focus:ring-orange-500 focus:outline-none aria-[invalid=true]:border-red-400 sm:min-h-10',
                    disabled && 'cursor-not-allowed opacity-50',
                    className,
                )}
            >
                <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                    {chosen.length === 0 ? (
                        <span className="font-normal text-slate-400">
                            {placeholder}
                        </span>
                    ) : (
                        chosen.map((option) => (
                            <span
                                key={option.value}
                                className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-50 py-0.5 pr-1 pl-2.5 text-xs font-semibold text-brand-600"
                            >
                                <span className="truncate">{option.label}</span>
                                <button
                                    type="button"
                                    aria-label={`Remove ${option.label}`}
                                    disabled={disabled}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        toggle(option.value);
                                    }}
                                    className="grid size-4 shrink-0 place-items-center rounded-full hover:bg-brand-100"
                                >
                                    <X className="size-3" />
                                </button>
                            </span>
                        ))
                    )}
                </div>
                <ChevronDown className="size-4 shrink-0 text-slate-400" />
            </div>
            {open ? (
                <div className="mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-slate-200/90 bg-surface p-1 shadow-float">
                    <div className="relative border-b border-slate-100 p-1 pb-1.5">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search"
                            aria-label="Search options"
                            autoComplete="off"
                            className="h-9 w-full rounded-lg bg-slate-50 pr-3 pl-8 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500/50"
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    const first = shown.find(
                                        (option) => !option.disabled,
                                    );

                                    if (first) {
                                        toggle(first.value);
                                    }
                                } else if (event.key === 'Escape') {
                                    setOpen(false);
                                }
                            }}
                        />
                    </div>
                    {shown.length === 0 ? (
                        <p className="px-3 py-3 text-center text-sm text-slate-500">
                            No results
                        </p>
                    ) : null}
                    {shown.map((option) => {
                        const active = value.includes(option.value);

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={active}
                                disabled={option.disabled}
                                onClick={() => toggle(option.value)}
                                className={cn(
                                    'relative flex min-h-11 w-full cursor-pointer items-center rounded-lg py-2 pr-8 pl-3 text-left text-sm font-medium text-slate-900 hover:bg-brand-50 disabled:opacity-40 sm:min-h-9',
                                    active && 'text-brand-600',
                                )}
                            >
                                {option.label}
                                {active ? (
                                    <Check className="absolute right-2.5 size-4" />
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
}
