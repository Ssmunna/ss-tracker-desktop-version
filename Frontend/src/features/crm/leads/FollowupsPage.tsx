import { BellPlus, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import {
    useGetCrmBootstrapQuery,
    useGetCrmFollowupsQuery,
} from '@/api/endpoints/crm';
import type { CrmDoneFollowup, CrmFollowupTab, CrmLead } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Modal, ModalContent } from '@/components/ui/modal';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/admin/org/shared';
import { usePermissions } from '@/hooks/usePermissions';
import { useUrlParams } from '@/hooks/useUrlParams';
import { formatDateTime } from '@/lib/date';

import { formatDuration } from './format';
import { ReminderForm } from './ReminderDialog';
import { ContactText, FollowupText, PhoneLinks, StatusPill } from './shared';
import { UpdatePanel } from './UpdatePanel';

const ALL = '__all';
const TABS: Array<{ value: CrmFollowupTab; label: string }> = [
    { value: 'today', label: 'Today' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'done', label: 'Done' },
];

/** Follow-ups to work: still to come today, overdue, upcoming, and the ones already done. */
export function CrmFollowupsPage() {
    const navigate = useNavigate();
    const { can } = usePermissions();
    const { params, set, reset } = useUrlParams();
    const { data: lists } = useGetCrmBootstrapQuery();
    const [updating, setUpdating] = useState<CrmLead | null>(null);
    const [reminding, setReminding] = useState<CrmLead | null>(null);
    const tab = (params.get('tab') as CrmFollowupTab | null) ?? 'today';
    const filters = {
        tab,
        user_id: params.get('agent') ?? '',
        from: params.get('from') ?? '',
        to: params.get('to') ?? '',
        page: Number(params.get('page') ?? 1),
    };
    const { data, isLoading, isError, refetch } =
        useGetCrmFollowupsQuery(filters);
    const counts = data?.meta.counts;
    const viewAll = can('crm.followups.view-all');
    const showRange = tab === 'upcoming' || tab === 'done';
    const activeCount = [filters.user_id, filters.from, filters.to].filter(
        Boolean,
    ).length;

    const leadColumns: Column<CrmLead>[] = [
        {
            key: 'time',
            header: 'When',
            cell: (lead) => <FollowupText lead={lead} />,
        },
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
                        {lead.note ?? lead.owner_name}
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
            header: 'Status',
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
            header: 'Last result',
            cell: (lead) => <ContactText lead={lead} />,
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
            key: 'actions',
            header: '',
            cell: (lead) =>
                lead.can.update ? (
                    <div
                        className="flex justify-end gap-1"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <Button size="sm" onClick={() => setUpdating(lead)}>
                            <Pencil className="size-4" /> Update
                        </Button>
                        <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Set a reminder for ${lead.business_name}`}
                            onClick={() => setReminding(lead)}
                        >
                            <BellPlus className="size-4" />
                        </Button>
                    </div>
                ) : null,
        },
    ];

    const doneColumns: Column<CrmDoneFollowup>[] = [
        { key: 'at', header: 'Done at', cell: (row) => formatDateTime(row.at) },
        {
            key: 'business',
            header: 'Business',
            primary: true,
            cell: (row) => (
                <span className="font-bold text-slate-900">
                    {row.lead.business_name}
                </span>
            ),
        },
        { key: 'phone', header: 'Phone', cell: (row) => row.lead.phone },
        {
            key: 'result',
            header: 'Result',
            cell: (row) =>
                `${row.type === 'call' ? 'Call' : 'Visit'}: ${row.contact_status?.name ?? ''}${row.call_duration ? ` · ${formatDuration(row.call_duration)}` : ''}`,
        },
        {
            key: 'note',
            header: 'Note',
            hideOnMobile: true,
            cell: (row) => row.note ?? '',
        },
        ...(viewAll
            ? [
                  {
                      key: 'agent',
                      header: 'Agent',
                      cell: (row: CrmDoneFollowup) => row.agent ?? '',
                  },
              ]
            : []),
    ];

    if (isError) {
        return (
            <ErrorState
                title="Could not load follow-ups"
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
                title="Follow-ups"
                description="Today shows what is still to come today; Overdue is already past."
            />

            <Tabs
                value={tab}
                onValueChange={(value) =>
                    set({ tab: value === 'today' ? null : value })
                }
            >
                <TabsList aria-label="Follow-up lists">
                    {TABS.map((item) => (
                        <TabsTrigger key={item.value} value={item.value}>
                            {item.label}
                            <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-600">
                                {counts?.[item.value] ?? 0}
                            </span>
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>

            {viewAll || showRange ? (
                <FilterBar activeCount={activeCount} onReset={reset}>
                    {viewAll ? (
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
                    {showRange ? (
                        <>
                            <Field label="From">
                                <Input
                                    type="date"
                                    value={filters.from}
                                    onChange={(event) =>
                                        set({ from: event.target.value })
                                    }
                                />
                            </Field>
                            <Field label="To">
                                <Input
                                    type="date"
                                    value={filters.to}
                                    onChange={(event) =>
                                        set({ to: event.target.value })
                                    }
                                />
                            </Field>
                        </>
                    ) : null}
                </FilterBar>
            ) : null}

            {tab === 'done' ? (
                <DataTable
                    columns={doneColumns}
                    rows={data?.items as CrmDoneFollowup[] | undefined}
                    rowKey={(row) => row.id}
                    loading={isLoading}
                    onRowClick={(row) => navigate(`/crm/leads/${row.lead.id}`)}
                    emptyTitle="Nothing done in this range"
                    emptyDescription="Follow-ups appear here once a call or visit is logged on them."
                />
            ) : (
                <DataTable
                    columns={leadColumns}
                    rows={data?.items as CrmLead[] | undefined}
                    rowKey={(lead) => lead.id}
                    loading={isLoading}
                    onRowClick={(lead) => navigate(`/crm/leads/${lead.id}`)}
                    emptyTitle="No follow-ups here"
                    emptyDescription="Set a follow-up date when you update a lead."
                />
            )}

            {data ? (
                <Pagination
                    page={data.meta.current_page}
                    pageCount={data.meta.last_page}
                    total={data.meta.total}
                    onPageChange={(next) => set({ page: String(next) })}
                />
            ) : null}

            <Modal
                open={updating !== null}
                onOpenChange={(open) => !open && setUpdating(null)}
            >
                {updating ? (
                    <ModalContent
                        size="lg"
                        title={updating.business_name}
                        description="Update this lead without leaving the list."
                    >
                        <UpdatePanel
                            key={updating.id}
                            lead={updating}
                            onSaved={() => setUpdating(null)}
                        />
                    </ModalContent>
                ) : null}
            </Modal>

            <Modal
                open={reminding !== null}
                onOpenChange={(open) => !open && setReminding(null)}
            >
                {reminding ? (
                    <ReminderForm
                        leadId={reminding.id}
                        businessName={reminding.business_name}
                        onDone={() => setReminding(null)}
                    />
                ) : null}
            </Modal>
        </div>
    );
}
