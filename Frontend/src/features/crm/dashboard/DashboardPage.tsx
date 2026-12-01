import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import {
    useGetCrmBootstrapQuery,
    useGetCrmDashboardQuery,
} from '@/api/endpoints/crm';
import type {
    CrmComparisonRow,
    CrmDashboard,
    CrmFigure,
    CrmPerformance,
    CrmRatio,
} from '@/api/crm-types';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/usePermissions';
import { useUrlParams } from '@/hooks/useUrlParams';
import { formatDateTime } from '@/lib/date';
import { cn } from '@/lib/utils';

import { formatDuration } from '../leads/format';

const ALL = '__all';
const money = (value: number) => Math.round(value).toLocaleString();
const clock = (seconds: number) => formatDuration(seconds) || '0:00';
const localToday = () => new Date().toLocaleDateString('en-CA');

const TILES: Array<{
    key: keyof CrmPerformance;
    label: string;
    format?: (value: number) => string;
}> = [
    { key: 'calls', label: 'Calls Made' },
    { key: 'connected_calls', label: 'Connected Calls' },
    { key: 'new_calls', label: 'New Calls' },
    { key: 'followup_calls', label: 'Followup Calls' },
    { key: 'connected_over_2min', label: 'Connected Calls > 2 Mins' },
    { key: 'demos', label: 'Demo' },
    { key: 'revenue', label: 'Sales Revenue', format: money },
    { key: 'talk_time', label: 'Talk time', format: clock },
];

/** The CRM dashboard: what you (or your agents) did, against targets, with the filters in the address. */
export function CrmDashboardPage() {
    const { params, set, reset } = useUrlParams();
    const { can } = usePermissions();
    const { data: lists } = useGetCrmBootstrapQuery();
    const agent = params.get('agent') ?? '';
    // `date` is the old single-day link; it reads as a one-day range.
    const from = params.get('from') ?? params.get('date') ?? '';
    const to = params.get('to') ?? params.get('date') ?? '';
    const filters = {
        from,
        to,
        'user_ids[]': agent ? [agent] : undefined,
        lead_source_id: params.get('source') ?? '',
        industry_id: params.get('industry') ?? '',
        problem_statement_id: params.get('problem') ?? '',
        comparison_period: params.get('compare') ?? '',
        funnel_scope: params.get('funnel') ?? '',
    };
    const { data, isLoading, isError, refetch } =
        useGetCrmDashboardQuery(filters);
    const widgets = data?.widgets;
    const viewAll = can('crm.dashboard.view-all');
    const activeCount = [
        from,
        to,
        agent,
        filters.lead_source_id,
        filters.industry_id,
        filters.problem_statement_id,
    ].filter(Boolean).length;
    const options = (rows: Array<{ id: number; name: string }> | undefined) => [
        { value: ALL, label: 'All' },
        ...(rows ?? []).map((row) => ({
            value: String(row.id),
            label: row.name,
        })),
    ];
    const pick = (key: string, value: string) =>
        set({ [key]: value === ALL ? null : value });

    if (isError) {
        return (
            <ErrorState
                title="Could not load the dashboard"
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
        <div className="space-y-5">
            <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                    {viewAll ? 'CRM dashboard' : 'My dashboard'}
                </h1>
                <p className="text-sm text-slate-500">
                    {data
                        ? data.filters.from === data.filters.to
                            ? `Numbers for ${data.filters.to}`
                            : `Numbers from ${data.filters.from} to ${data.filters.to}`
                        : 'Numbers for today'}
                    ; the month blocks cover the whole month of the last day.
                </p>
            </div>

            <FilterBar activeCount={activeCount} onReset={reset}>
                <Field label="From">
                    <Input
                        type="date"
                        value={from}
                        max={to || undefined}
                        onChange={(event) =>
                            set({ from: event.target.value, date: null })
                        }
                    />
                </Field>
                <Field label="To">
                    <Input
                        type="date"
                        value={to}
                        min={from || undefined}
                        onChange={(event) =>
                            set({ to: event.target.value, date: null })
                        }
                    />
                </Field>
                {viewAll ? (
                    <Field label="Agent">
                        <Select
                            className="w-44"
                            value={agent || ALL}
                            onValueChange={(value) => pick('agent', value)}
                            options={options(lists?.agents)}
                        />
                    </Field>
                ) : null}
                <Field label="Lead source">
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
                <Field label="Problem statement">
                    <Select
                        className="w-44"
                        value={filters.problem_statement_id || ALL}
                        onValueChange={(value) => pick('problem', value)}
                        options={options(lists?.problem_statements)}
                    />
                </Field>
            </FilterBar>

            {isLoading ? (
                <Skeleton className="h-96 w-full" />
            ) : widgets && Object.keys(widgets).length === 0 ? (
                <Card variant="flush">
                    <EmptyState
                        title="Nothing to show"
                        description="Your role has no dashboard widgets. Ask a manager to turn them on."
                    />
                </Card>
            ) : (
                <>
                    {widgets?.followups ? (
                        <FollowupStrip data={widgets.followups} />
                    ) : null}
                    {widgets?.today ? (
                        <Block
                            title={
                                data?.filters.from === data?.filters.to &&
                                data?.filters.to === localToday()
                                    ? "Today's performance"
                                    : data?.filters.from === data?.filters.to
                                      ? `Performance on ${data?.filters.to}`
                                      : 'Performance in the selected dates'
                            }
                        >
                            <Tiles data={widgets.today} />
                        </Block>
                    ) : null}
                    {widgets?.month ? (
                        <Block title="Month performance">
                            <Tiles data={widgets.month} />
                        </Block>
                    ) : null}
                    {widgets?.targets ? (
                        <Block title="Target vs achievement">
                            {widgets.targets.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                    No monthly targets are set.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {widgets.targets.map((row) => (
                                        <div
                                            key={row.key}
                                            className="space-y-1"
                                        >
                                            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                                                <span className="font-semibold text-slate-900">
                                                    {row.label}
                                                </span>
                                                <span className="text-slate-600">
                                                    {money(row.achieved)} /{' '}
                                                    {money(row.target)} ·{' '}
                                                    <strong>
                                                        {row.percent}%
                                                    </strong>
                                                </span>
                                            </div>
                                            <ProgressBar
                                                value={row.percent}
                                                label={row.label}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Block>
                    ) : null}
                    {widgets?.ratios ? (
                        <Block title="Metrics">
                            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                                <Ratio
                                    label="CCR"
                                    hint="Connected ÷ calls"
                                    ratio={widgets.ratios.ccr}
                                />
                                <Ratio
                                    label="DCR"
                                    hint="Demo ÷ connected"
                                    ratio={widgets.ratios.dcr}
                                />
                                <Ratio
                                    label="LSR"
                                    hint="Sales ÷ leads called"
                                    ratio={widgets.ratios.lsr}
                                />
                                <Ratio
                                    label="TAR"
                                    hint="Target achievement"
                                    ratio={widgets.ratios.tar}
                                />
                            </div>
                        </Block>
                    ) : null}
                    {widgets?.comparison ? (
                        <Comparison
                            rows={widgets.comparison}
                            period={params.get('compare') ?? 'month'}
                            onPeriod={(value) => set({ compare: value })}
                            onAgent={(id) => set({ agent: String(id) })}
                        />
                    ) : null}
                    {widgets?.funnel ? (
                        <Block
                            title="Sales funnel"
                            action={
                                <Select
                                    aria-label="Funnel leads"
                                    className="w-44"
                                    value={filters.funnel_scope || 'all'}
                                    onValueChange={(value) =>
                                        set({
                                            funnel:
                                                value === 'all' ? null : value,
                                        })
                                    }
                                    options={[
                                        { value: 'all', label: 'All leads' },
                                        {
                                            value: 'created',
                                            label: 'Created this month',
                                        },
                                    ]}
                                />
                            }
                        >
                            <div className="space-y-2">
                                {widgets.funnel.steps.map((step) => (
                                    <div
                                        key={step.name}
                                        className="flex items-center gap-3"
                                    >
                                        <span className="w-32 shrink-0 text-sm font-semibold text-slate-700">
                                            {step.name}
                                        </span>
                                        <div className="h-6 flex-1 overflow-hidden rounded-lg bg-slate-100">
                                            <div
                                                className="h-full rounded-lg"
                                                style={{
                                                    width: `${widgets.funnel!.total ? (step.count / widgets.funnel!.total) * 100 : 0}%`,
                                                    backgroundColor: step.color,
                                                }}
                                            />
                                        </div>
                                        <span className="w-24 shrink-0 text-right text-sm text-slate-600">
                                            <strong>{step.count}</strong>
                                            {step.conversion !== null
                                                ? ` · ${step.conversion}%`
                                                : ''}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </Block>
                    ) : null}
                </>
            )}
        </div>
    );
}

function Block({
    title,
    action,
    children,
}: {
    title: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">{title}</h2>
                {action}
            </div>
            {children}
        </Card>
    );
}

function Tiles({ data }: { data: CrmPerformance }) {
    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {TILES.map((tile) => (
                <Tile
                    key={tile.key}
                    label={tile.label}
                    figure={data[tile.key]}
                    format={tile.format}
                />
            ))}
        </div>
    );
}

function Tile({
    label,
    figure,
    format = (value) => String(value),
}: {
    label: string;
    figure: CrmFigure;
    format?: (value: number) => string;
}) {
    const percent = figure.target ? (figure.done / figure.target) * 100 : null;

    return (
        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-2xl font-bold text-slate-900">
                {format(figure.done)}
            </p>
            <p className="text-xs font-medium text-slate-500">{label}</p>
            {figure.target ? (
                <>
                    <ProgressBar
                        value={percent ?? 0}
                        label={`${label} target`}
                    />
                    <p className="text-[11px] text-slate-400">
                        Target {format(figure.target)} ·{' '}
                        {Math.round(percent ?? 0)}%
                    </p>
                </>
            ) : null}
        </div>
    );
}

function Ratio({
    label,
    hint,
    ratio,
}: {
    label: string;
    hint: string;
    ratio: CrmRatio;
}) {
    return (
        <div
            className="rounded-xl border border-slate-200 bg-white p-3"
            title={`${ratio.numerator} of ${ratio.denominator}`}
        >
            <p className="text-2xl font-bold text-slate-900">
                {ratio.value === null ? '–' : `${ratio.value}%`}
            </p>
            <p className="text-xs font-bold text-slate-700">{label}</p>
            <p className="text-[11px] text-slate-400">{hint}</p>
        </div>
    );
}

type SortKey = Exclude<keyof CrmComparisonRow, 'user'>;

function Comparison({
    rows,
    period,
    onPeriod,
    onAgent,
}: {
    rows: CrmComparisonRow[];
    period: string;
    onPeriod: (value: string) => void;
    onAgent: (id: number) => void;
}) {
    const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
        key: 'revenue',
        desc: true,
    });
    const sorted = [...rows].sort((a, b) =>
        sort.desc ? b[sort.key] - a[sort.key] : a[sort.key] - b[sort.key],
    );
    const top = Math.max(1, ...rows.map((row) => row.revenue));
    const columns: Array<[SortKey, string]> = [
        ['calls', 'Calls'],
        ['connected', 'Connected'],
        ['talk_time', 'Talk time'],
        ['demos', 'Demo'],
        ['revenue', 'Revenue'],
        ['new_clients', 'New client'],
        ['followup_clients', 'Followup client'],
    ];

    return (
        <Block
            title="Agent performance comparison"
            action={
                <Select
                    aria-label="Comparison period"
                    className="w-36"
                    value={period}
                    onValueChange={onPeriod}
                    options={[
                        { value: 'month', label: 'This month' },
                        { value: 'day', label: 'Selected dates' },
                    ]}
                />
            }
        >
            <div className="overflow-x-auto">
                <table className="w-full min-w-max text-left text-sm">
                    <thead className="text-xs text-slate-500">
                        <tr>
                            <th className="p-2">Agent</th>
                            {columns.map(([key, label]) => (
                                <th key={key} className="p-2">
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-1 font-bold hover:text-slate-900"
                                        onClick={() =>
                                            setSort((current) => ({
                                                key,
                                                desc:
                                                    current.key === key
                                                        ? !current.desc
                                                        : true,
                                            }))
                                        }
                                    >
                                        {label}
                                        {sort.key === key ? (
                                            sort.desc ? (
                                                <ArrowDown className="size-3" />
                                            ) : (
                                                <ArrowUp className="size-3" />
                                            )
                                        ) : null}
                                    </button>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((row) => (
                            <tr
                                key={row.user.id}
                                className="border-t border-slate-100"
                            >
                                <td className="p-2">
                                    <button
                                        type="button"
                                        className="font-bold text-slate-900 hover:underline"
                                        onClick={() => onAgent(row.user.id)}
                                    >
                                        {row.user.name}
                                    </button>
                                </td>
                                <td className="p-2">{row.calls}</td>
                                <td className="p-2">{row.connected}</td>
                                <td className="p-2">{clock(row.talk_time)}</td>
                                <td className="p-2">{row.demos}</td>
                                <td className="p-2">
                                    <div className="flex items-center gap-2">
                                        <span
                                            aria-hidden
                                            className="h-2 rounded-full bg-brand"
                                            style={{
                                                width: `${Math.max(2, (row.revenue / top) * 60)}px`,
                                            }}
                                        />
                                        {money(row.revenue)}
                                    </div>
                                </td>
                                <td className="p-2">{row.new_clients}</td>
                                <td className="p-2">{row.followup_clients}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Block>
    );
}

function FollowupStrip({
    data,
}: {
    data: NonNullable<CrmDashboard['widgets']['followups']>;
}) {
    return (
        <div className="grid gap-3 md:grid-cols-3">
            <Link to="/crm/followups">
                <Card interactive className="space-y-1">
                    <p className="text-2xl font-bold text-slate-900">
                        {data.today}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                        Today&apos;s follow-ups
                    </p>
                </Card>
            </Link>
            <Link to="/crm/followups?tab=overdue">
                <Card interactive className="space-y-1">
                    <p
                        className={cn(
                            'text-2xl font-bold',
                            data.overdue > 0
                                ? 'text-red-600'
                                : 'text-slate-900',
                        )}
                    >
                        {data.overdue}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                        Overdue follow-ups
                    </p>
                </Card>
            </Link>
            <Card className="space-y-1">
                <p className="text-xs font-bold text-slate-700">
                    Reminders due
                </p>
                {data.reminders_due.length === 0 ? (
                    <p className="text-sm text-slate-400">None right now.</p>
                ) : (
                    <ul className="space-y-1">
                        {data.reminders_due.slice(0, 3).map((reminder) => (
                            <li key={reminder.id} className="text-sm">
                                <Link
                                    className="font-semibold text-brand-600 hover:underline"
                                    to={`/crm/leads/${reminder.lead.id}`}
                                >
                                    {reminder.lead.business_name}
                                </Link>{' '}
                                <span className="text-xs text-slate-500">
                                    {formatDateTime(reminder.remind_at)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
        </div>
    );
}
