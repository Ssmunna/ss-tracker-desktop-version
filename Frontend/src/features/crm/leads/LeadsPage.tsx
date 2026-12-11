import { Download, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { useAppSelector } from '@/app/hooks';
import {
    useAssignCrmLeadsMutation,
    useGetCrmBootstrapQuery,
    useGetCrmLeadsQuery,
} from '@/api/endpoints/crm';
import type { CrmLead } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/admin/org/shared';
import { selectMe } from '@/features/auth/authSlice';
import { usePermissions } from '@/hooks/usePermissions';
import { useRun } from '@/hooks/useRun';
import { useUrlParams } from '@/hooks/useUrlParams';
import { downloadFile } from '@/lib/download';
import { formatDate } from '@/lib/date';
import { cn } from '@/lib/utils';

import { AddLeadForm } from './AddLeadModal';
import { ContactText, FollowupText, PhoneLinks, StatusPill } from './shared';

const ALL = '__all';
const FOLLOWUPS = [
    { value: 'today', label: 'Today' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'none', label: 'No follow-up' },
];

/** All Leads: the agent's own leads, or every lead for people who may see them all. */
/** How many leads a page can hold; the server does the paging and counting. */
const PAGE_SIZES = [10, 25, 50, 100];

export function CrmLeadsPage() {
    const navigate = useNavigate();
    const run = useRun();
    const me = useAppSelector(selectMe)!;
    const { can } = usePermissions();
    const { params, set, reset } = useUrlParams();
    const { data: lists } = useGetCrmBootstrapQuery();
    const [assign, { isLoading: assigning }] = useAssignCrmLeadsMutation();
    const [adding, setAdding] = useState(false);
    // The selection belongs to one page of one filtered list; another page or filter starts empty.
    const listKey = params.toString();
    const [selection, setSelection] = useState<{ key: string; ids: number[] }>({
        key: '',
        ids: [],
    });
    const selected = selection.key === listKey ? selection.ids : [];
    const setSelected = (next: number[] | ((current: number[]) => number[])) =>
        setSelection({
            key: listKey,
            ids: typeof next === 'function' ? next(selected) : next,
        });
    const [agent, setAgent] = useState<string>();
    const search = params.get('search') ?? '';
    const [draft, setDraft] = useState(search);
    const page = Number(params.get('page') ?? 1);
    const perPage = PAGE_SIZES.includes(Number(params.get('per_page')))
        ? Number(params.get('per_page'))
        : PAGE_SIZES[1];
    const filters = {
        search,
        lead_source_id: params.get('source') ?? '',
        industry_id: params.get('industry') ?? '',
        problem_statement_id: params.get('problem') ?? '',
        contact_status_id: params.get('contact') ?? '',
        'lead_status_id[]': params.get('status') ?? '',
        assigned_to: params.get('agent') ?? '',
        followup: params.get('followup') ?? '',
        created_from: params.get('from') ?? '',
        created_to: params.get('to') ?? '',
        page,
        per_page: perPage,
    };
    const { data, isLoading, isError, refetch } = useGetCrmLeadsQuery(filters);
    const viewAll = can('crm.leads.view-all');
    const canAssign = can('crm.leads.assign');
    const rows = data?.items;
    const activeCount = [
        search,
        filters.lead_source_id,
        filters.industry_id,
        filters.problem_statement_id,
        filters.contact_status_id,
        filters.assigned_to,
        filters.followup,
        filters.created_from,
        filters.created_to,
    ].filter(Boolean).length;
    const counts = data?.meta.status_counts ?? {};
    const totalCount = Object.values(counts).reduce((a, b) => a + b, 0);

    useEffect(() => {
        if (draft === search) {
            return;
        }

        const timer = window.setTimeout(() => set({ search: draft }), 350);

        return () => window.clearTimeout(timer);
    }, [draft, search, set]);

    const options = (
        rowsList: Array<{ id: number; name: string }> | undefined,
    ) => [
        { value: ALL, label: 'All' },
        ...(rowsList ?? []).map((row) => ({
            value: String(row.id),
            label: row.name,
        })),
    ];
    const pick = (key: string, value: string) =>
        set({ [key]: value === ALL ? null : value });
    const allSelected =
        !!rows?.length && rows.every((row) => selected.includes(row.id));

    const columns: Column<CrmLead>[] = [
        ...(canAssign
            ? [
                  {
                      key: 'select',
                      header: '',
                      className: 'w-10',
                      hideOnMobile: true,
                      cell: (lead: CrmLead) => (
                          <div onClick={(event) => event.stopPropagation()}>
                              <Checkbox
                                  aria-label={`Select ${lead.business_name}`}
                                  checked={selected.includes(lead.id)}
                                  onCheckedChange={(checked) =>
                                      setSelected((current) =>
                                          checked === true
                                              ? [...current, lead.id]
                                              : current.filter(
                                                    (id) => id !== lead.id,
                                                ),
                                      )
                                  }
                              />
                          </div>
                      ),
                  },
              ]
            : []),
        {
            key: 'business',
            header: 'Business',
            primary: true,
            cell: (lead) => (
                <div className="min-w-0">
                    <p className="font-bold text-slate-900">
                        {lead.business_name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                        {[lead.owner_name, lead.location?.name]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </div>
            ),
        },
        {
            key: 'phone',
            header: 'Phone',
            cell: (lead) => <PhoneLinks lead={lead} />,
        },
        {
            key: 'status',
            header: 'Lead status',
            cell: (lead) =>
                lead.lead_status ? (
                    <StatusPill
                        name={lead.lead_status.name}
                        color={lead.lead_status.color}
                    />
                ) : null,
        },
        {
            key: 'contact',
            header: 'Call / Visit',
            cell: (lead) => <ContactText lead={lead} />,
        },
        {
            key: 'followup',
            header: 'Follow-up',
            cell: (lead) => <FollowupText lead={lead} />,
        },
        {
            key: 'source',
            header: 'Source',
            hideOnMobile: true,
            cell: (lead) => lead.lead_source?.name ?? '',
        },
        {
            key: 'industry',
            header: 'Industry',
            hideOnMobile: true,
            cell: (lead) => lead.industry?.name ?? '',
        },
        {
            key: 'sales',
            header: 'Sales value',
            hideOnMobile: true,
            cell: (lead) => lead.sales_value ?? '–',
        },
        ...(viewAll
            ? [
                  {
                      key: 'agent',
                      header: 'Agent',
                      cell: (lead: CrmLead) => lead.owner?.name ?? '',
                  },
              ]
            : []),
        {
            key: 'created',
            header: 'Created',
            hideOnMobile: true,
            cell: (lead) => formatDate(lead.created_at),
        },
    ];

    if (isError) {
        return (
            <ErrorState
                title="Could not load leads"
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
                title="All leads"
                description={
                    viewAll
                        ? 'Every lead. Only its agent can update it.'
                        : 'The leads assigned to you.'
                }
                action={
                    <div className="flex gap-2">
                        {can('crm.leads.export') ? (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    const query = new URLSearchParams(params);
                                    query.delete('page');
                                    void downloadFile(
                                        `/crm/leads/export?${query}`,
                                        'crm-leads.xlsx',
                                    ).catch((error: Error) =>
                                        toast.error(error.message),
                                    );
                                }}
                            >
                                <Download className="size-4" /> Export
                            </Button>
                        ) : null}
                        {can('crm.leads.create') ? (
                            <Button onClick={() => setAdding(true)}>
                                <Plus className="size-4" /> Add lead
                            </Button>
                        ) : null}
                    </div>
                }
            />

            {viewAll ? (
                <Tabs
                    value={
                        filters.assigned_to === String(me.user.id)
                            ? 'mine'
                            : 'all'
                    }
                    onValueChange={(value) =>
                        set({
                            agent: value === 'mine' ? String(me.user.id) : null,
                        })
                    }
                >
                    <TabsList aria-label="Lead scope">
                        <TabsTrigger value="mine">My leads</TabsTrigger>
                        <TabsTrigger value="all">All leads</TabsTrigger>
                    </TabsList>
                </Tabs>
            ) : null}

            <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Lead status"
            >
                <StatusChip
                    label="All"
                    count={totalCount}
                    active={!filters['lead_status_id[]']}
                    onClick={() => set({ status: null })}
                />
                {lists?.lead_statuses.map((status) => (
                    <StatusChip
                        key={status.id}
                        label={status.name}
                        count={counts[String(status.id)] ?? 0}
                        color={status.color}
                        active={
                            filters['lead_status_id[]'] === String(status.id)
                        }
                        onClick={() => set({ status: String(status.id) })}
                    />
                ))}
            </div>

            <FilterBar activeCount={activeCount} onReset={reset}>
                <Field label="Search" className="min-w-52 flex-1">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            className="pl-9"
                            value={draft}
                            placeholder="Phone, business, owner, email"
                            onChange={(event) => setDraft(event.target.value)}
                        />
                    </div>
                </Field>
                <Field label="Source">
                    <Select
                        className="w-40"
                        value={filters.lead_source_id || ALL}
                        onValueChange={(value) => pick('source', value)}
                        options={options(lists?.lead_sources)}
                    />
                </Field>
                <Field label="Industry">
                    <Select
                        className="w-40"
                        value={filters.industry_id || ALL}
                        onValueChange={(value) => pick('industry', value)}
                        options={options(lists?.industries)}
                    />
                </Field>
                <Field label="Problem">
                    <Select
                        className="w-44"
                        value={filters.problem_statement_id || ALL}
                        onValueChange={(value) => pick('problem', value)}
                        options={options(lists?.problem_statements)}
                    />
                </Field>
                <Field label="Call / Visit">
                    <Select
                        className="w-40"
                        value={filters.contact_status_id || ALL}
                        onValueChange={(value) => pick('contact', value)}
                        options={options(lists?.contact_statuses)}
                    />
                </Field>
                <Field label="Follow-up">
                    <Select
                        className="w-36"
                        value={filters.followup || ALL}
                        onValueChange={(value) => pick('followup', value)}
                        options={[{ value: ALL, label: 'All' }, ...FOLLOWUPS]}
                    />
                </Field>
                {viewAll ? (
                    <Field label="Agent">
                        <Select
                            className="w-40"
                            value={filters.assigned_to || ALL}
                            onValueChange={(value) => pick('agent', value)}
                            options={options(lists?.agents)}
                        />
                    </Field>
                ) : null}
                <Field label="Created from">
                    <Input
                        type="date"
                        value={filters.created_from}
                        onChange={(event) => set({ from: event.target.value })}
                    />
                </Field>
                <Field label="Created to">
                    <Input
                        type="date"
                        value={filters.created_to}
                        onChange={(event) => set({ to: event.target.value })}
                    />
                </Field>
            </FilterBar>

            {canAssign && rows?.length ? (
                <div
                    className={cn(
                        'flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-surface p-3',
                        selected.length > 0 && 'border-brand-200 bg-brand-50',
                    )}
                >
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <Checkbox
                            aria-label="Select all leads on this page"
                            checked={allSelected}
                            onCheckedChange={(checked) =>
                                setSelected(
                                    checked === true
                                        ? rows.map((row) => row.id)
                                        : [],
                                )
                            }
                        />
                        {selected.length > 0
                            ? `${selected.length} selected`
                            : 'Select this page'}
                    </label>
                    {selected.length > 0 ? (
                        <>
                            <Select
                                aria-label="Assign to agent"
                                className="w-48"
                                value={agent}
                                onValueChange={setAgent}
                                placeholder="Assign to..."
                                options={(lists?.agents ?? []).map((a) => ({
                                    value: String(a.id),
                                    label: a.name,
                                }))}
                            />
                            <Button
                                size="sm"
                                disabled={!agent}
                                loading={assigning}
                                onClick={async () => {
                                    if (
                                        await run(
                                            assign({
                                                lead_ids: selected,
                                                assigned_to: Number(agent),
                                            }),
                                        )
                                    ) {
                                        setSelected([]);
                                    }
                                }}
                            >
                                Assign
                            </Button>
                        </>
                    ) : null}
                </div>
            ) : null}

            <DataTable
                columns={columns}
                rows={rows}
                rowKey={(lead) => lead.id}
                loading={isLoading}
                onRowClick={(lead) => navigate(`/crm/leads/${lead.id}`)}
                emptyTitle="No leads found"
                emptyDescription={
                    activeCount > 0
                        ? 'Try changing or resetting the filters.'
                        : 'Add a lead to get started.'
                }
            />

            {data ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">Show</span>
                        <Select
                            aria-label="Leads per page"
                            density="compact"
                            className="w-24"
                            value={String(perPage)}
                            onValueChange={(value) =>
                                set({
                                    per_page:
                                        Number(value) === PAGE_SIZES[1]
                                            ? null
                                            : value,
                                    page: null,
                                })
                            }
                            options={PAGE_SIZES.map((size) => ({
                                value: String(size),
                                label: String(size),
                            }))}
                        />
                    </div>
                    <div className="min-w-0 flex-1 sm:flex-none">
                        <Pagination
                            page={data.meta.current_page}
                            pageCount={data.meta.last_page}
                            total={data.meta.total}
                            onPageChange={(next) => set({ page: String(next) })}
                        />
                    </div>
                </div>
            ) : null}

            <Modal open={adding} onOpenChange={setAdding}>
                {adding ? (
                    <AddLeadForm
                        onDone={(id) => {
                            setAdding(false);
                            navigate(`/crm/leads/${id}`);
                        }}
                    />
                ) : null}
            </Modal>
        </div>
    );
}

function StatusChip({
    label,
    count,
    color,
    active,
    onClick,
}: {
    label: string;
    count: number;
    color?: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                'flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none',
                active
                    ? 'border-brand bg-brand-100 text-brand-600'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
            )}
        >
            {color ? (
                <span
                    aria-hidden
                    className="size-2 rounded-full"
                    style={{ backgroundColor: color }}
                />
            ) : null}
            {label}
            <span className="text-slate-400">{count}</span>
        </button>
    );
}
