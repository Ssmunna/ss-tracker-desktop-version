import { Link } from 'react-router';

import { useGetCrmTodayReportQuery } from '@/api/endpoints/crm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDuration } from '../leads/format';

import {
    PercentCell,
    ReportFilterBar,
    ReportPage,
    SimpleTable,
} from './shared';
import { useReportFilters } from './useReportFilters';
import { money } from '../leads/format';

const clock = (seconds: number | null) =>
    formatDuration(seconds ?? 0) || '0:00';

/** One day: each agent's numbers against the daily target, and everything that happened. */
export function CrmTodayReportPage() {
    const { params, set, reset, filters } = useReportFilters({ date: 'date' });
    const { data, isLoading, isError, refetch } =
        useGetCrmTodayReportQuery(filters);

    return (
        <ReportPage
            title="Today report"
            description="One day, agent by agent."
            exportName="today"
            params={params}
            filters={
                <ReportFilterBar
                    set={set}
                    reset={reset}
                    params={params}
                    withStatus
                >
                    <Field label="Date">
                        <Input
                            type="date"
                            value={filters.date ?? ''}
                            onChange={(event) =>
                                set({ date: event.target.value })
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
                    {data.is_holiday ? (
                        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                            {data.date} is a holiday, so daily targets are not
                            counted.
                        </p>
                    ) : null}

                    <SimpleTable
                        title={`Agents · ${data.date}`}
                        head={[
                            'Agent',
                            'Calls',
                            'Connected',
                            'New',
                            'Followup',
                            '> 2 min',
                            'Demo',
                            'Revenue',
                            'Talk time',
                            'Demo time',
                        ]}
                    >
                        {data.agents.map((row) => (
                            <tr key={row.user.id}>
                                <td className="font-bold">{row.user.name}</td>
                                <Cell
                                    value={row.calls}
                                    target={row.targets.calls}
                                />
                                <Cell
                                    value={row.connected_calls}
                                    target={row.targets.connected_calls}
                                />
                                <td>{row.new_calls}</td>
                                <Cell
                                    value={row.followup_calls}
                                    target={row.targets.followup_calls}
                                />
                                <td>{row.connected_over_2min}</td>
                                <Cell
                                    value={row.demos}
                                    target={row.targets.demos}
                                />
                                <Cell
                                    value={row.revenue}
                                    target={row.targets.revenue}
                                    format={money}
                                />
                                <Cell
                                    value={row.talk_time}
                                    target={row.targets.talk_time}
                                    format={clock}
                                />
                                <td>{clock(row.demo_time)}</td>
                            </tr>
                        ))}
                        <tr className="bg-slate-50 font-bold">
                            <td>Total</td>
                            <td>{data.total.calls}</td>
                            <td>{data.total.connected_calls}</td>
                            <td>{data.total.new_calls}</td>
                            <td>{data.total.followup_calls}</td>
                            <td>{data.total.connected_over_2min}</td>
                            <td>{data.total.demos}</td>
                            <td>{money(data.total.revenue)}</td>
                            <td>{clock(data.total.talk_time)}</td>
                            <td>{clock(data.total.demo_time)}</td>
                        </tr>
                    </SimpleTable>

                    <SimpleTable
                        title="Calls and visits"
                        head={[
                            'Time',
                            'Agent',
                            'Business',
                            'Type',
                            'Result',
                            'Duration',
                            'Lead status',
                            'Note',
                        ]}
                        note={
                            data.activities_truncated
                                ? 'Showing the first 500. Export for the rest.'
                                : undefined
                        }
                    >
                        {data.activities.map((row, index) => (
                            <tr key={index}>
                                <td>{row.time}</td>
                                <td>{row.agent}</td>
                                <td>
                                    <Link
                                        className="font-bold hover:underline"
                                        to={`/crm/leads/${row.lead_id}`}
                                    >
                                        {row.business_name}
                                    </Link>
                                </td>
                                <td className="capitalize">{row.type}</td>
                                <td>
                                    {row.status}{' '}
                                    {row.is_demo ? (
                                        <Badge tone="brand">Demo</Badge>
                                    ) : null}
                                </td>
                                <td>
                                    {row.duration ? clock(row.duration) : '–'}
                                </td>
                                <td>{row.lead_status ?? ''}</td>
                                <td className="max-w-xs truncate">
                                    {row.note}
                                </td>
                            </tr>
                        ))}
                    </SimpleTable>

                    <SimpleTable
                        title="Sales closed"
                        head={['Agent', 'Business', 'Amount', 'Products']}
                    >
                        {data.sales.map((row, index) => (
                            <tr key={index}>
                                <td>{row.agent}</td>
                                <td>{row.business_name}</td>
                                <td className="font-bold">
                                    {money(row.amount)}
                                </td>
                                <td>{row.items || '–'}</td>
                            </tr>
                        ))}
                    </SimpleTable>

                    <SimpleTable
                        title="Leads added"
                        head={['Business', 'Phone', 'Source', 'Agent']}
                    >
                        {data.leads_added.map((row) => (
                            <tr key={row.lead_id}>
                                <td>
                                    <Link
                                        className="font-bold hover:underline"
                                        to={`/crm/leads/${row.lead_id}`}
                                    >
                                        {row.business_name}
                                    </Link>
                                </td>
                                <td>{row.phone}</td>
                                <td>{row.source}</td>
                                <td>{row.agent}</td>
                            </tr>
                        ))}
                    </SimpleTable>
                </>
            )}
        </ReportPage>
    );
}

function Cell({
    value,
    target,
    format = String,
}: {
    value: number;
    target?: { target: number; percent: number };
    format?: (value: number) => string;
}) {
    return (
        <td>
            {format(value)}
            {target ? (
                <>
                    {' '}
                    <PercentCell value={target.percent} />
                </>
            ) : null}
        </td>
    );
}
