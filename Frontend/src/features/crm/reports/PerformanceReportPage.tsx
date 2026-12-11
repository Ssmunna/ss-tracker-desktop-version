import { useGetCrmPerformanceReportQuery } from '@/api/endpoints/crm';
import type { CrmBreakdownRow } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDuration } from '../leads/format';

import { ReportFilterBar, ReportPage, SimpleTable } from './shared';
import { useReportFilters } from './useReportFilters';
import { money } from '../leads/format';

const METRICS = [
    ['calls', 'Calls'],
    ['connected_calls', 'Connected calls'],
    ['new_calls', 'New calls'],
    ['followup_calls', 'Followup calls'],
    ['connected_over_2min', 'Connected > 2 min'],
    ['demos', 'Demo'],
    ['revenue', 'Revenue'],
    ['sales', 'Sales'],
    ['talk_time', 'Talk time (seconds)'],
    ['demo_time', 'Demo time (seconds)'],
    ['new_clients', 'New clients'],
    ['followup_clients', 'Followup clients'],
] as const;
const clock = (seconds: number) => formatDuration(seconds) || '0:00';
const pct = (value: number | null) => (value === null ? '–' : `${value}%`);

/** A range: agents side by side, a trend, the funnel, and which sources and industries perform. */
export function CrmPerformanceReportPage() {
    const { params, set, reset, filters } = useReportFilters({
        from: 'from',
        to: 'to',
        group_by: 'group',
        metric: 'metric',
    });
    const { data, isLoading, isError, refetch } =
        useGetCrmPerformanceReportQuery(filters);
    const group = filters.group_by || 'day';
    const metric = filters.metric || 'calls';

    return (
        <ReportPage
            title="Performance report"
            description="Agents compared over a date range."
            exportName="performance"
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
                    <Field label="Trend by">
                        <Select
                            className="w-32"
                            value={group}
                            onValueChange={(value) =>
                                set({ group: value === 'day' ? null : value })
                            }
                            options={[
                                { value: 'day', label: 'Day' },
                                { value: 'week', label: 'Week' },
                                { value: 'month', label: 'Month' },
                            ]}
                        />
                    </Field>
                    <Field label="Trend metric">
                        <Select
                            className="w-44"
                            value={metric}
                            onValueChange={(value) =>
                                set({
                                    metric: value === 'calls' ? null : value,
                                })
                            }
                            options={METRICS.map(([value, label]) => ({
                                value,
                                label,
                            }))}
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
                        title={`Agents · ${data.range.from} to ${data.range.to}`}
                        head={[
                            'Agent',
                            'Calls',
                            'Connected',
                            'Talk time',
                            'Demo time',
                            'Demo',
                            'Revenue',
                            'New client',
                            'Followup client',
                            'CCR',
                            'DCR',
                            'LSR',
                            'TAR',
                        ]}
                        note="TAR needs monthly targets, so it only shows when the range is inside one month."
                    >
                        {[
                            ...data.agents.map((a) => ({
                                ...a,
                                name: a.user.name,
                            })),
                            {
                                ...data.total,
                                name: 'Total',
                                user: { id: 0, name: 'Total' },
                            },
                        ].map((row) => (
                            <tr
                                key={row.user.id}
                                className={
                                    row.user.id === 0
                                        ? 'bg-slate-50 font-bold'
                                        : ''
                                }
                            >
                                <td className="font-bold">{row.name}</td>
                                <td>{row.calls}</td>
                                <td>{row.connected_calls}</td>
                                <td>{clock(row.talk_time)}</td>
                                <td>{clock(row.demo_time)}</td>
                                <td>{row.demos}</td>
                                <td>{money(row.revenue)}</td>
                                <td>{row.new_clients}</td>
                                <td>{row.followup_clients}</td>
                                <td>{pct(row.ratios.ccr)}</td>
                                <td>{pct(row.ratios.dcr)}</td>
                                <td>{pct(row.ratios.lsr)}</td>
                                <td>{pct(row.ratios.tar)}</td>
                            </tr>
                        ))}
                    </SimpleTable>

                    <SimpleTable
                        title={`Trend: ${METRICS.find(([value]) => value === metric)?.[1]} by ${group}`}
                        head={[
                            'Period',
                            ...data.trend.series.map((s) => s.user.name),
                        ]}
                    >
                        {data.trend.labels.map((label, index) => (
                            <tr key={label}>
                                <td className="font-semibold">{label}</td>
                                {data.trend.series.map((series) => (
                                    <td key={series.user.id}>
                                        {metric === 'talk_time' || metric === 'demo_time'
                                            ? clock(series.values[index])
                                            : metric === 'revenue'
                                              ? money(series.values[index])
                                              : series.values[index]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </SimpleTable>

                    <Card className="space-y-2">
                        <h2 className="text-base font-bold text-slate-900">
                            Funnel (leads created in the range)
                        </h2>
                        {data.funnel.steps.map((step) => (
                            <div
                                key={step.name}
                                className="flex items-center gap-3"
                            >
                                <span className="w-32 shrink-0 text-sm font-semibold text-slate-700">
                                    {step.name}
                                </span>
                                <div className="h-5 flex-1 overflow-hidden rounded-lg bg-slate-100">
                                    <div
                                        className="h-full rounded-lg"
                                        style={{
                                            width: `${data.funnel.total ? (step.count / data.funnel.total) * 100 : 0}%`,
                                            backgroundColor: step.color,
                                        }}
                                    />
                                </div>
                                <span className="w-20 shrink-0 text-right text-sm">
                                    <strong>{step.count}</strong>
                                    {step.conversion !== null
                                        ? ` · ${step.conversion}%`
                                        : ''}
                                </span>
                            </div>
                        ))}
                    </Card>

                    <Breakdown title="By lead source" rows={data.by_source} />
                    <Breakdown title="By industry" rows={data.by_industry} />
                </>
            )}
        </ReportPage>
    );
}

function Breakdown({
    title,
    rows,
}: {
    title: string;
    rows: CrmBreakdownRow[];
}) {
    return (
        <SimpleTable
            title={title}
            head={['Name', 'Leads', 'Connected', 'Demo', 'Sales', 'Revenue']}
        >
            {rows.map((row) => (
                <tr key={row.id}>
                    <td className="font-bold">{row.name}</td>
                    <td>{row.leads}</td>
                    <td>{row.connected}</td>
                    <td>{row.demos}</td>
                    <td>{row.sales}</td>
                    <td>{money(row.revenue)}</td>
                </tr>
            ))}
        </SimpleTable>
    );
}
