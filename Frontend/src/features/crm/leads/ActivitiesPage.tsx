import { Download, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import {
    useGetCrmActivitiesQuery,
    useGetCrmBootstrapQuery,
} from '@/api/endpoints/crm';
import type { CrmActivityRow } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/features/admin/org/shared';
import { usePermissions } from '@/hooks/usePermissions';
import { useUrlParams } from '@/hooks/useUrlParams';
import { formatDate, formatDateTime } from '@/lib/date';
import { downloadFile } from '@/lib/download';

import { formatDuration } from './format';

const ALL = '__all';
const TYPES = [
    ['call', 'Call'],
    ['visit', 'Visit'],
    ['updated', 'Updated'],
    ['sale', 'Sale'],
    ['created', 'Lead added'],
    ['imported', 'Imported'],
    ['assigned', 'Reassigned'],
    ['reminder_set', 'Reminder set'],
    ['deleted', 'Deleted'],
] as const;
const LABEL = Object.fromEntries(TYPES) as Record<string, string>;

function describe(activity: CrmActivityRow) {
    const parts: string[] = [];

    if (activity.contact_status) {
        parts.push(activity.contact_status);
    }

    if (activity.call_duration) {
        parts.push(formatDuration(activity.call_duration));
    }

    if (activity.status_to) {
        parts.push(`${activity.status_from ?? '–'} → ${activity.status_to}`);
    }

    if (activity.type === 'sale' && activity.meta?.amount) {
        parts.push(activity.meta.amount);
    }

    return parts.join(' · ');
}

/** Every CRM action on one timeline: calls, visits, updates, sales, reassigns. */
export function CrmActivitiesPage() {
    const { can } = usePermissions();
    const { params, set, reset } = useUrlParams();
    const { data: lists } = useGetCrmBootstrapQuery();
    const search = params.get('search') ?? '';
    const [draft, setDraft] = useState(search);
    const filters = {
        user_id: params.get('agent') ?? '',
        'type[]': params.get('type') ?? '',
        search,
        from: params.get('from') ?? '',
        to: params.get('to') ?? '',
        page: Number(params.get('page') ?? 1),
    };
    const { data, isLoading, isError, refetch } =
        useGetCrmActivitiesQuery(filters);
    const activeCount = [
        search,
        filters.user_id,
        filters['type[]'],
        filters.from,
        filters.to,
    ].filter(Boolean).length;

    useEffect(() => {
        if (draft === search) {
            return;
        }

        const timer = window.setTimeout(() => set({ search: draft }), 350);

        return () => window.clearTimeout(timer);
    }, [draft, search, set]);

    const days = new Map<string, CrmActivityRow[]>();

    for (const activity of data?.items ?? []) {
        const day = activity.created_at.slice(0, 10);
        days.set(day, [...(days.get(day) ?? []), activity]);
    }

    if (isError) {
        return (
            <ErrorState
                title="Could not load activities"
                action={
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => refetch()}
                    >
                        Try again
                    </Button>
                }
            />
        );
    }

    return (
        <div className="space-y-4">
            <PageHeader
                title="Activities"
                description={
                    can('crm.activities.view-all')
                        ? 'Everything that happened in the CRM.'
                        : 'Your actions and what happened on your leads.'
                }
                action={
                    can('crm.reports.export') ? (
                        <Button
                            variant="outline"
                            onClick={() => {
                                const query = new URLSearchParams(params);
                                query.delete('page');
                                void downloadFile(
                                    `/crm/activities/export?${query}`,
                                    'crm-activities.xlsx',
                                ).catch((error: Error) =>
                                    toast.error(error.message),
                                );
                            }}
                        >
                            <Download className="size-4" /> Export
                        </Button>
                    ) : null
                }
            />

            <FilterBar activeCount={activeCount} onReset={reset}>
                <Field label="Search lead" className="min-w-52 flex-1">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            className="pl-9"
                            value={draft}
                            placeholder="Business or phone"
                            onChange={(event) => setDraft(event.target.value)}
                        />
                    </div>
                </Field>
                {can('crm.activities.view-all') ? (
                    <Field label="Agent">
                        <Select
                            className="w-44"
                            value={filters.user_id || ALL}
                            onValueChange={(value) =>
                                set({ agent: value === ALL ? null : value })
                            }
                            options={[
                                { value: ALL, label: 'All agents' },
                                ...(lists?.agents ?? []).map((agent) => ({
                                    value: String(agent.id),
                                    label: agent.name,
                                })),
                            ]}
                        />
                    </Field>
                ) : null}
                <Field label="Type">
                    <Select
                        className="w-40"
                        value={filters['type[]'] || ALL}
                        onValueChange={(value) =>
                            set({ type: value === ALL ? null : value })
                        }
                        options={[
                            { value: ALL, label: 'All types' },
                            ...TYPES.map(([value, label]) => ({
                                value,
                                label,
                            })),
                        ]}
                    />
                </Field>
                <Field label="From">
                    <Input
                        type="date"
                        value={filters.from}
                        onChange={(event) => set({ from: event.target.value })}
                    />
                </Field>
                <Field label="To">
                    <Input
                        type="date"
                        value={filters.to}
                        onChange={(event) => set({ to: event.target.value })}
                    />
                </Field>
            </FilterBar>

            {isLoading ? (
                <Skeleton className="h-64 w-full" />
            ) : data && data.items.length === 0 ? (
                <Card variant="flush">
                    <EmptyState
                        title="No activity found"
                        description="Try a wider date range or fewer filters."
                    />
                </Card>
            ) : (
                [...days.entries()].map(([day, items]) => (
                    <section key={day} className="space-y-2">
                        <h2 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                            {formatDate(day)}
                        </h2>
                        <Card
                            variant="flush"
                            className="divide-y divide-slate-100"
                        >
                            {items.map((activity) => (
                                <div
                                    key={activity.id}
                                    className="flex flex-wrap items-start gap-3 p-3"
                                >
                                    <Badge tone="brand">
                                        {LABEL[activity.type] ?? activity.type}
                                    </Badge>
                                    <div className="min-w-0 flex-1">
                                        {activity.lead.id ? (
                                            <Link
                                                to={`/crm/leads/${activity.lead.id}`}
                                                className="font-bold text-slate-900 hover:underline"
                                            >
                                                {activity.lead.business_name}
                                            </Link>
                                        ) : null}
                                        <p className="text-sm text-slate-600">
                                            {describe(activity)}
                                        </p>
                                        {activity.note ? (
                                            <p className="text-sm break-words whitespace-pre-wrap text-slate-700">
                                                {activity.note}
                                            </p>
                                        ) : null}
                                    </div>
                                    <p className="text-[11px] text-slate-400">
                                        {activity.user ?? 'System'} ·{' '}
                                        {formatDateTime(activity.created_at)}
                                    </p>
                                </div>
                            ))}
                        </Card>
                    </section>
                ))
            )}

            {data ? (
                <Pagination
                    page={data.meta.current_page}
                    pageCount={data.meta.last_page}
                    total={data.meta.total}
                    onPageChange={(next) => set({ page: String(next) })}
                />
            ) : null}
        </div>
    );
}
