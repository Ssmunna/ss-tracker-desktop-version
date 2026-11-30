import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';

import { useGetCrmBootstrapQuery } from '@/api/endpoints/crm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { Select } from '@/components/ui/select';
import { PageHeader } from '@/features/admin/org/shared';
import { usePermissions } from '@/hooks/usePermissions';
import { downloadFile } from '@/lib/download';
import { cn } from '@/lib/utils';

const ALL = '__all';

export function ReportPage({
    title,
    description,
    exportName,
    params,
    children,
    filters,
}: {
    title: string;
    description: string;
    exportName: string;
    params: URLSearchParams;
    filters: ReactNode;
    children: ReactNode;
}) {
    const { can } = usePermissions();

    return (
        <div className="space-y-4">
            <PageHeader
                title={title}
                description={description}
                action={
                    can('crm.reports.export') ? (
                        <Button
                            variant="outline"
                            onClick={() => {
                                const query = new URLSearchParams(params);
                                const agent = query.get('agent');
                                query.delete('agent');

                                if (agent) {
                                    query.set('user_ids[]', agent);
                                }

                                for (const [from, to] of [
                                    ['source', 'lead_source_id'],
                                    ['industry', 'industry_id'],
                                    ['problem', 'problem_statement_id'],
                                    ['status', 'lead_status_id'],
                                ]) {
                                    const value = query.get(from);
                                    query.delete(from);

                                    if (value) {
                                        query.set(to, value);
                                    }
                                }

                                query.set('export', 'xlsx');
                                void downloadFile(
                                    `/crm/reports/${exportName}?${query}`,
                                    `crm-${exportName}-report.xlsx`,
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
            {filters}
            {children}
        </div>
    );
}

/** Agent, source, industry, problem and lead status, plus the page's own date controls. */
export function ReportFilterBar({
    set,
    reset,
    params,
    children,
    withStatus = false,
}: {
    set: (next: Record<string, string | null>) => void;
    reset: () => void;
    params: URLSearchParams;
    children?: ReactNode;
    withStatus?: boolean;
}) {
    const { can } = usePermissions();
    const { data: lists } = useGetCrmBootstrapQuery();
    const options = (rows: Array<{ id: number; name: string }> | undefined) => [
        { value: ALL, label: 'All' },
        ...(rows ?? []).map((row) => ({
            value: String(row.id),
            label: row.name,
        })),
    ];
    const pick = (key: string, value: string) =>
        set({ [key]: value === ALL ? null : value });
    const active = ['agent', 'source', 'industry', 'problem', 'status'].filter(
        (key) => params.get(key),
    ).length;

    return (
        <FilterBar activeCount={active} onReset={reset}>
            {children}
            {can('crm.reports.view-all') ? (
                <Field label="Agent">
                    <Select
                        className="w-44"
                        value={params.get('agent') ?? ALL}
                        onValueChange={(v) => pick('agent', v)}
                        options={options(lists?.agents)}
                    />
                </Field>
            ) : null}
            <Field label="Lead source">
                <Select
                    className="w-40"
                    value={params.get('source') ?? ALL}
                    onValueChange={(v) => pick('source', v)}
                    options={options(lists?.lead_sources)}
                />
            </Field>
            <Field label="Industry">
                <Select
                    className="w-40"
                    value={params.get('industry') ?? ALL}
                    onValueChange={(v) => pick('industry', v)}
                    options={options(lists?.industries)}
                />
            </Field>
            <Field label="Problem statement">
                <Select
                    className="w-44"
                    value={params.get('problem') ?? ALL}
                    onValueChange={(v) => pick('problem', v)}
                    options={options(lists?.problem_statements)}
                />
            </Field>
            {withStatus ? (
                <Field label="Lead status">
                    <Select
                        className="w-40"
                        value={params.get('status') ?? ALL}
                        onValueChange={(v) => pick('status', v)}
                        options={options(lists?.lead_statuses)}
                    />
                </Field>
            ) : null}
        </FilterBar>
    );
}

/** Target % cell colour: met, close, behind. */
export function PercentCell({ value }: { value: number | null }) {
    if (value === null) {
        return <span className="text-slate-400">–</span>;
    }

    return (
        <span
            className={cn(
                'font-bold',
                value >= 100
                    ? 'text-emerald-600'
                    : value >= 70
                      ? 'text-amber-600'
                      : 'text-red-600',
            )}
        >
            {value}%
        </span>
    );
}

/** A plain scrolling table card: sticky header, no card chrome of its own. */
export function SimpleTable({
    title,
    head,
    children,
    note,
}: {
    title?: string;
    head: string[];
    children: ReactNode;
    note?: string;
}) {
    return (
        <Card variant="flush" className="overflow-hidden">
            {title ? (
                <h2 className="p-4 pb-2 text-base font-bold text-slate-900">
                    {title}
                </h2>
            ) : null}
            <div className="max-h-[32rem] overflow-auto">
                <table className="w-full min-w-max text-left text-sm">
                    <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                        <tr>
                            {head.map((label) => (
                                <th key={label} className="p-2.5 font-bold">
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="[&_td]:border-t [&_td]:border-slate-100 [&_td]:p-2.5">
                        {children}
                    </tbody>
                </table>
            </div>
            {note ? <p className="p-3 text-xs text-slate-500">{note}</p> : null}
        </Card>
    );
}
