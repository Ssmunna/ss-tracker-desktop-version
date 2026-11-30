import { Link } from 'react-router';

import { useGetCrmFollowupsReportQuery } from '@/api/endpoints/crm';
import type { CrmFollowupState } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime } from '@/lib/date';

import {
    PercentCell,
    ReportFilterBar,
    ReportPage,
    SimpleTable,
} from './shared';
import { useReportFilters } from './useReportFilters';

const STATE: Record<
    CrmFollowupState,
    {
        label: string;
        tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
    }
> = {
    done_on_time: { label: 'Done on time', tone: 'success' },
    done_late: { label: 'Done late', tone: 'warning' },
    missed: { label: 'Missed', tone: 'danger' },
    overdue: { label: 'Overdue', tone: 'danger' },
    pending: { label: 'Still to come', tone: 'info' },
};

/** Follow-ups that fell due in a range and what became of each one. */
export function CrmFollowupsReportPage() {
    const { params, set, reset, filters } = useReportFilters({
        from: 'from',
        to: 'to',
    });
    const { data, isLoading, isError, refetch } =
        useGetCrmFollowupsReportQuery(filters);

    return (
        <ReportPage
            title="Followups report"
            description="Every follow-up that fell due in the range, and whether it was called on time, late, or missed."
            exportName="followups"
            params={params}
            filters={
                <ReportFilterBar
                    set={set}
                    reset={reset}
                    params={params}
                    withStatus
                >
                    <Field label="From">
                        <Input
                            type="date"
                            value={filters.from ?? ''}
                            onChange={(event) =>
                                set({ from: event.target.value })
                            }
                        />
                    </Field>
                    <Field label="To">
                        <Input
                            type="date"
                            value={filters.to ?? ''}
                            onChange={(event) =>
                                set({ to: event.target.value })
                            }
                        />
                    </Field>
                </ReportFilterBar>
            }
        >
            {isError ? (
                <ErrorState
                    title="Could not load the report"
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
            ) : isLoading || !data ? (
                <Skeleton className="h-64 w-full" />
            ) : (
                <>
                    <SimpleTable
                        head={[
                            'Agent',
                            'Due',
                            'Done on time',
                            'Done late',
                            'Missed',
                            'Still to come',
                            'On time',
                        ]}
                    >
                        {data.summary.map((row) => (
                            <tr key={row.user.id}>
                                <td className="font-bold">{row.user.name}</td>
                                <td>{row.due}</td>
                                <td>{row.done_on_time}</td>
                                <td>{row.done_late}</td>
                                <td>{row.missed}</td>
                                <td>{row.pending}</td>
                                <td>
                                    <PercentCell value={row.on_time_percent} />
                                </td>
                            </tr>
                        ))}
                        <tr className="bg-slate-50 font-bold">
                            <td>Total</td>
                            <td>{data.total.due}</td>
                            <td>{data.total.done_on_time}</td>
                            <td>{data.total.done_late}</td>
                            <td>{data.total.missed}</td>
                            <td>{data.total.pending}</td>
                            <td>
                                <PercentCell
                                    value={data.total.on_time_percent}
                                />
                            </td>
                        </tr>
                    </SimpleTable>

                    <SimpleTable
                        title="Daily due list"
                        head={[
                            'Due',
                            'Business',
                            'Phone',
                            'Agent',
                            'State',
                            'Resolved',
                            'Note',
                        ]}
                        note={
                            data.list_truncated
                                ? 'Showing the first 500 rows. Narrow the range or filters, or export for the rest.'
                                : undefined
                        }
                    >
                        {data.list.map((row, index) => (
                            <tr key={`${row.lead_id}-${row.due_at}-${index}`}>
                                <td>{formatDateTime(row.due_at)}</td>
                                <td>
                                    {row.lead_id ? (
                                        <Link
                                            className="font-bold hover:underline"
                                            to={`/crm/leads/${row.lead_id}`}
                                        >
                                            {row.business_name}
                                        </Link>
                                    ) : (
                                        row.business_name
                                    )}
                                </td>
                                <td>{row.phone}</td>
                                <td>{row.agent}</td>
                                <td>
                                    <Badge tone={STATE[row.state].tone}>
                                        {STATE[row.state].label}
                                    </Badge>
                                </td>
                                <td>
                                    {row.resolved_at
                                        ? formatDateTime(row.resolved_at)
                                        : '–'}
                                </td>
                                <td className="max-w-xs truncate">
                                    {row.note}
                                </td>
                            </tr>
                        ))}
                    </SimpleTable>
                </>
            )}
        </ReportPage>
    );
}
