import { Check, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';

import {
    useDeleteCrmReminderMutation,
    useDoneCrmReminderMutation,
    useGetCrmRemindersQuery,
    useSnoozeCrmReminderMutation,
} from '@/api/endpoints/crm';
import type { CrmReminder } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/admin/org/shared';
import { useRun } from '@/hooks/useRun';
import { useUrlParams } from '@/hooks/useUrlParams';
import { formatDateTime } from '@/lib/date';

type Status = 'due' | 'upcoming' | 'done';

/** The reminders you set on your leads: due now, coming up, and finished. */
export function CrmRemindersPage() {
    const navigate = useNavigate();
    const run = useRun();
    const { params, set } = useUrlParams();
    const status = (params.get('status') as Status | null) ?? 'due';
    const page = Number(params.get('page') ?? 1);
    const { data, isLoading, isError, refetch } = useGetCrmRemindersQuery({
        status,
        page,
    });
    const [snooze] = useSnoozeCrmReminderMutation();
    const [done] = useDoneCrmReminderMutation();
    const [remove] = useDeleteCrmReminderMutation();

    const columns: Column<CrmReminder>[] = [
        {
            key: 'at',
            header: 'Remind at',
            cell: (row) => formatDateTime(row.remind_at),
        },
        {
            key: 'lead',
            header: 'Lead',
            primary: true,
            cell: (row) => (
                <div className="min-w-0">
                    <p className="font-bold text-slate-900">
                        {row.lead.business_name}
                    </p>
                    <p className="text-xs text-slate-500">{row.lead.phone}</p>
                </div>
            ),
        },
        {
            key: 'note',
            header: 'Note',
            cell: (row) =>
                row.note ??
                (row.closed_reason === 'reassigned'
                    ? 'Lead was reassigned'
                    : row.closed_reason === 'acted'
                      ? 'Done: you updated the lead'
                      : ''),
        },
        {
            key: 'actions',
            header: '',
            cell: (row) =>
                status === 'done' ? null : (
                    <div
                        className="flex items-center justify-end gap-1"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <Select
                            aria-label={`Snooze ${row.lead.business_name}`}
                            className="w-32"
                            placeholder="Snooze"
                            options={[
                                { value: '10', label: '10 minutes' },
                                { value: '30', label: '30 minutes' },
                                { value: '60', label: '1 hour' },
                            ]}
                            onValueChange={(value) =>
                                void run(
                                    snooze({
                                        id: row.id,
                                        minutes: Number(value) as 10 | 30 | 60,
                                    }),
                                )
                            }
                        />
                        <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Mark ${row.lead.business_name} done`}
                            onClick={() => void run(done(row.id))}
                        >
                            <Check className="size-4" />
                        </Button>
                        <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete reminder for ${row.lead.business_name}`}
                            onClick={() => void run(remove(row.id))}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                ),
        },
    ];

    if (isError) {
        return (
            <ErrorState
                title="Could not load reminders"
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
                title="Reminders"
                description="Only you can see these. They pop up in the CRM when their time comes."
            />
            <Tabs
                value={status}
                onValueChange={(value) =>
                    set({ status: value === 'due' ? null : value })
                }
            >
                <TabsList aria-label="Reminder lists">
                    <TabsTrigger value="due">Due</TabsTrigger>
                    <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                    <TabsTrigger value="done">Done</TabsTrigger>
                </TabsList>
            </Tabs>
            <DataTable
                columns={columns}
                rows={data?.items}
                rowKey={(row) => row.id}
                loading={isLoading}
                onRowClick={(row) => navigate(`/crm/leads/${row.lead.id}`)}
                emptyTitle={
                    status === 'due' ? 'Nothing is due' : 'No reminders here'
                }
                emptyDescription="Set a reminder from a lead's page or from the follow-up list."
            />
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
