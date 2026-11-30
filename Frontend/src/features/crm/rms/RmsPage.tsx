import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import {
    useGetCrmBootstrapQuery,
    useGetCrmResourcesQuery,
} from '@/api/endpoints/crm';
import type { CrmResource } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/features/admin/org/shared';
import { usePermissions } from '@/hooks/usePermissions';
import { useUrlParams } from '@/hooks/useUrlParams';
import { formatDate } from '@/lib/date';

import { ResourceForm } from './ResourceForm';
import { TYPE_META, TYPE_OPTIONS } from './meta';
import { PinMark } from './shared';

const ALL = '__all';

/** The team's shared library: scripts, price lists, demo videos, brochures. */
export function CrmRmsPage() {
    const navigate = useNavigate();
    const { can } = usePermissions();
    const { params, set, reset } = useUrlParams();
    const { data: lists } = useGetCrmBootstrapQuery();
    const [adding, setAdding] = useState(false);
    const search = params.get('search') ?? '';
    const [draft, setDraft] = useState(search);
    const filters = {
        search,
        category_id: params.get('category') ?? '',
        type: params.get('type') ?? '',
        from: params.get('from') ?? '',
        to: params.get('to') ?? '',
        page: Number(params.get('page') ?? 1),
    };
    const { data, isLoading, isError, refetch } =
        useGetCrmResourcesQuery(filters);
    const active = [
        search,
        filters.category_id,
        filters.type,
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

    const pinned = data?.items.filter((item) => item.is_pinned) ?? [];
    const others = data?.items.filter((item) => !item.is_pinned) ?? [];

    if (isError) {
        return (
            <ErrorState
                title="Could not load resources"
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
                title="Resources"
                description="Scripts, price lists, videos and documents shared with the CRM team."
                action={
                    can('crm.rms.manage') ? (
                        <Button onClick={() => setAdding(true)}>
                            <Plus className="size-4" /> Add resource
                        </Button>
                    ) : null
                }
            />

            <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Category"
            >
                <CategoryChip
                    label="All"
                    active={!filters.category_id}
                    onClick={() => set({ category: null })}
                />
                {lists?.resource_categories.map((category) => (
                    <CategoryChip
                        key={category.id}
                        label={category.name}
                        active={filters.category_id === String(category.id)}
                        onClick={() => set({ category: String(category.id) })}
                    />
                ))}
            </div>

            <FilterBar activeCount={active} onReset={reset}>
                <Field label="Search" className="min-w-52 flex-1">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            className="pl-9"
                            value={draft}
                            placeholder="Title or description"
                            onChange={(event) => setDraft(event.target.value)}
                        />
                    </div>
                </Field>
                <Field label="Type">
                    <Select
                        className="w-40"
                        value={filters.type || ALL}
                        onValueChange={(value) =>
                            set({ type: value === ALL ? null : value })
                        }
                        options={[
                            { value: ALL, label: 'All types' },
                            ...TYPE_OPTIONS,
                        ]}
                    />
                </Field>
                <Field label="Added from">
                    <Input
                        type="date"
                        value={filters.from}
                        onChange={(event) => set({ from: event.target.value })}
                    />
                </Field>
                <Field label="Added to">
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
                        title="No resources found"
                        description={
                            can('crm.rms.manage')
                                ? 'Add the first script, video or document for the team.'
                                : 'Nothing has been shared with you yet.'
                        }
                    />
                </Card>
            ) : (
                <>
                    {pinned.length > 0 ? (
                        <Grid title="Pinned" items={pinned} />
                    ) : null}
                    <Grid
                        title={pinned.length > 0 ? 'All resources' : undefined}
                        items={others}
                    />
                </>
            )}

            {data ? (
                <Pagination
                    page={data.meta.current_page}
                    pageCount={data.meta.last_page}
                    total={data.meta.total}
                    onPageChange={(next) => set({ page: String(next) })}
                />
            ) : null}

            <Modal open={adding} onOpenChange={setAdding}>
                {adding ? (
                    <ResourceForm
                        resource={null}
                        onDone={(saved) => {
                            setAdding(false);
                            navigate(`/crm/rms/${saved.id}`);
                        }}
                    />
                ) : null}
            </Modal>
        </div>
    );
}

function CategoryChip({
    label,
    active,
    onClick,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={`min-h-9 rounded-full border px-3 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none ${active ? 'border-brand bg-brand-100 text-brand-600' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
        >
            {label}
        </button>
    );
}

function Grid({ title, items }: { title?: string; items: CrmResource[] }) {
    return (
        <section className="space-y-2">
            {title ? (
                <h2 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {title}
                </h2>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => {
                    const { icon: Icon, label } = TYPE_META[item.type];

                    return (
                        <Link
                            key={item.id}
                            to={`/crm/rms/${item.id}`}
                            className="block focus-visible:outline-none"
                        >
                            <Card interactive className="flex h-full gap-3 p-3">
                                {item.thumbnail ? (
                                    <img
                                        src={item.thumbnail}
                                        alt=""
                                        loading="lazy"
                                        className="h-16 w-24 shrink-0 rounded-lg object-cover"
                                    />
                                ) : (
                                    <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                                        <Icon className="size-6" />
                                    </span>
                                )}
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <p className="font-bold break-words text-slate-900">
                                            {item.title}
                                        </p>
                                        {item.is_pinned ? <PinMark /> : null}
                                        {item.is_new ? (
                                            <Badge tone="success">New</Badge>
                                        ) : null}
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        {label}
                                        {item.category
                                            ? ` · ${item.category.name}`
                                            : ''}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        {item.created_by} ·{' '}
                                        {formatDate(item.created_at)}
                                    </p>
                                </div>
                            </Card>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
