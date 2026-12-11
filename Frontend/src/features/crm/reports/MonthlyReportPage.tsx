import { useGetCrmMonthlyReportQuery } from '@/api/endpoints/crm';
import type { CrmMonthlyAgent } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/date';
import { formatDuration } from '../leads/format';

import {
    PercentCell,
    ReportFilterBar,
    ReportPage,
    SimpleTable,
} from './shared';
import { useReportFilters } from './useReportFilters';
import { money } from '../leads/format';

const clock = (seconds: number) => formatDuration(seconds) || '0:00';

/** One month: targets and achievement per agent, the month day by day, and the sales. */
export function CrmMonthlyReportPage() {
    const { params, set, reset, filters } = useReportFilters({
        month: 'month',
    });
    const { data, isLoading, isError, refetch } =
        useGetCrmMonthlyReportQuery(filters);

    return (
        <ReportPage
            title="Monthly report"
            description="Targets against achievement for the month."
            exportName="monthly"
            params={params}
            filters={
                <ReportFilterBar
                    set={set}
                    reset={reset}
                    params={params}
                    withStatus
                >
                    <Field label="Month">
                        <Input
                            type="month"
                            value={filters.month ?? ''}
                            onChange={(event) =>
                                set({ month: event.target.value })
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
                            'Calls',
                            'Connected',
                            'Followup',
                            'Talk time',
                            'Demo time',
                            'Demo',
                            'Sales',
                            'Revenue',
                            'TAR',
                        ]}
                    >
                        {[...data.agents, data.total].map((agent) => (
                            <tr
                                key={agent.user.id}
                                className={
                                    agent.user.id === 0
                                        ? 'bg-slate-50 font-bold'
                                        : ''
                                }
                            >
                                <td className="font-bold">{agent.user.name}</td>
                                <td>{agent.calls}</td>
                                <td>{agent.connected_calls}</td>
                                <td>{agent.followup_calls}</td>
                                <td>{clock(agent.talk_time)}</td>
                                <td>{clock(agent.demo_time)}</td>
                                <td>{agent.demos}</td>
                                <td>{agent.sales}</td>
                                <td>{money(agent.revenue)}</td>
                                <td>
                                    <PercentCell value={agent.tar} />
                                </td>
                            </tr>
                        ))}
                    </SimpleTable>

                    <div className="grid gap-3 lg:grid-cols-2">
                        {[...data.agents, data.total]
                            .filter((agent) => agent.targets.length > 0)
                            .map((agent) => (
                                <TargetCard key={agent.user.id} agent={agent} />
                            ))}
                    </div>

                    <SimpleTable
                        title="Day by day"
                        head={[
                            'Date',
                            'Calls',
                            'Connected',
                            'New',
                            'Followup',
                            '> 2 min',
                            'Demo',
                            'Revenue',
                            'Talk time',
                            'Demo time',
                            'Daily target',
                        ]}
                    >
                        {data.days.map((day) => (
                            <tr
                                key={day.date}
                                className={
                                    day.is_holiday
                                        ? 'bg-slate-50 text-slate-400'
                                        : ''
                                }
                            >
                                <td>
                                    {formatDate(day.date)}
                                    {day.is_holiday ? ' · off' : ''}
                                </td>
                                <td>{day.calls}</td>
                                <td>{day.connected_calls}</td>
                                <td>{day.new_calls}</td>
                                <td>{day.followup_calls}</td>
                                <td>{day.connected_over_2min}</td>
                                <td>{day.demos}</td>
                                <td>{money(day.revenue)}</td>
                                <td>{clock(day.talk_time)}</td>
                                <td>{clock(day.demo_time)}</td>
                                <td>
                                    {day.met === null ? (
                                        '–'
                                    ) : day.met ? (
                                        <Badge tone="success">Met</Badge>
                                    ) : (
                                        <Badge tone="danger">Missed</Badge>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </SimpleTable>

                    <SimpleTable
                        title="Sales"
                        head={[
                            'Date',
                            'Agent',
                            'Business',
                            'Amount',
                            'Products',
                        ]}
                    >
                        {data.sales.map((sale, index) => (
                            <tr key={index}>
                                <td>{formatDate(sale.date)}</td>
                                <td>{sale.agent}</td>
                                <td>{sale.business_name}</td>
                                <td className="font-bold">
                                    {money(sale.amount)}
                                </td>
                                <td>{sale.items || '–'}</td>
                            </tr>
                        ))}
                    </SimpleTable>
                    {data.product_totals.length > 0 ? (
                        <p className="text-sm text-slate-600">
                            Products sold:{' '}
                            {data.product_totals
                                .map((p) => `${p.product}: ${p.quantity}`)
                                .join(' · ')}
                        </p>
                    ) : null}
                </>
            )}
        </ReportPage>
    );
}

function TargetCard({ agent }: { agent: CrmMonthlyAgent }) {
    return (
        <Card className="space-y-2">
            <p className="font-bold text-slate-900">{agent.user.name}</p>
            {agent.targets.map((row) => (
                <div
                    key={row.key}
                    className="flex items-baseline justify-between gap-2 text-sm"
                >
                    <span className="text-slate-600">{row.label}</span>
                    <span>
                        {money(row.achieved)} / {money(row.target)}{' '}
                        <PercentCell value={row.percent} />
                    </span>
                </div>
            ))}
        </Card>
    );
}
