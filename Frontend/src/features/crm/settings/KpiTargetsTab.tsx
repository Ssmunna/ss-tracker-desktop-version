import { History, Pencil, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useGetCrmKpiHistoryQuery,
    useGetCrmKpiTargetsQuery,
    useSaveCrmKpiTargetsMutation,
} from '@/api/endpoints/crm';
import type { CrmKpiOverview } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/date';

type Agent = CrmKpiOverview['agents'][number];
type Period = 'daily' | 'monthly';

/** Daily and monthly targets per agent. A change starts from a date, so past reports keep their targets. */
export function KpiTargetsTab() {
    const [period, setPeriod] = useState<Period>('monthly');
    const { data, isLoading, isError, refetch } =
        useGetCrmKpiTargetsQuery(period);
    const [editing, setEditing] = useState<Agent | 'all' | null>(null);
    const [history, setHistory] = useState<Agent | null>(null);
    const columns = [
        ...(data?.metrics ?? []).map((metric) => ({
            key: metric.key,
            label: metric.label,
        })),
        ...(data?.products ?? []).map((product) => ({
            key: `product_sales:${product.id}`,
            label: `${product.name} sales`,
        })),
    ];

    const tableColumns: Column<Agent>[] = [
        {
            key: 'name',
            header: 'Agent',
            primary: true,
            cell: (agent) => (
                <span className="font-bold text-slate-900">{agent.name}</span>
            ),
        },
        ...columns.map((column) => ({
            key: column.key,
            header: column.label,
            cell: (agent: Agent) => agent.targets[column.key] ?? '–',
        })),
        {
            key: 'actions',
            header: '',
            cell: (agent) => (
                <div className="flex justify-end gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit targets of ${agent.name}`}
                        onClick={() => setEditing(agent)}
                    >
                        <Pencil className="size-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Target history of ${agent.name}`}
                        onClick={() => setHistory(agent)}
                    >
                        <History className="size-4" />
                    </Button>
                </div>
            ),
        },
    ];

    if (isError) {
        return (
            <ErrorState
                title="Could not load targets"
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
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-2xl text-sm text-slate-500">
                    What each agent should reach{' '}
                    {period === 'daily' ? 'every working day' : 'every month'}.
                    A target of 0 or an empty box means no target (clear a box
                    and save to remove that target). Talk time is in minutes.
                </p>
                <Button onClick={() => setEditing('all')}>
                    <Users className="size-4" /> Set for all agents
                </Button>
            </div>

            <Tabs
                value={period}
                onValueChange={(value) => setPeriod(value as Period)}
            >
                <TabsList aria-label="Target period">
                    <TabsTrigger value="monthly">Monthly</TabsTrigger>
                    <TabsTrigger value="daily">Daily</TabsTrigger>
                </TabsList>
            </Tabs>

            <DataTable
                columns={tableColumns}
                rows={data?.agents}
                rowKey={(agent) => agent.id}
                loading={isLoading}
                emptyTitle="No CRM agents yet"
                emptyDescription="Give someone the CRM Agent role in Team first."
            />

            <Modal
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                {editing && data ? (
                    <TargetForm
                        key={`${period}-${editing === 'all' ? 'all' : editing.id}`}
                        period={period}
                        agent={editing === 'all' ? null : editing}
                        columns={columns}
                        onDone={() => setEditing(null)}
                    />
                ) : null}
            </Modal>

            <Modal
                open={history !== null}
                onOpenChange={(open) => !open && setHistory(null)}
            >
                {history ? <HistoryView agent={history} /> : null}
            </Modal>
        </div>
    );
}

function TargetForm({
    period,
    agent,
    columns,
    onDone,
}: {
    period: Period;
    agent: Agent | null;
    columns: Array<{ key: string; label: string }>;
    onDone: () => void;
}) {
    const [save, { isLoading }] = useSaveCrmKpiTargetsMutation();
    const [values, setValues] = useState<Record<string, string>>(() =>
        Object.fromEntries(
            columns.map((column) => [
                column.key,
                String(agent?.targets[column.key] ?? ''),
            ]),
        ),
    );
    const [from, setFrom] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    return (
        <ModalContent
            size="lg"
            title={
                agent
                    ? `${period === 'daily' ? 'Daily' : 'Monthly'} targets: ${agent.name}`
                    : `${period === 'daily' ? 'Daily' : 'Monthly'} targets for all agents`
            }
            description={
                agent
                    ? undefined
                    : 'These replace the targets of every agent from the date below.'
            }
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        loading={isLoading}
                        onClick={async () => {
                            // Clearing a box of an agent who has that target removes it (saved as 0);
                            // a box that was empty and still is stays untouched.
                            const targets = columns
                                .filter(
                                    (column) =>
                                        values[column.key] !== '' ||
                                        (agent?.targets[column.key] ?? 0) > 0,
                                )
                                .map((column) => {
                                    const [metric, product] =
                                        column.key.split(':');

                                    return {
                                        metric,
                                        product_id: product
                                            ? Number(product)
                                            : undefined,
                                        value: Number(values[column.key] || 0),
                                    };
                                });

                            if (targets.length === 0) {
                                toast.error('Enter at least one target.');

                                return;
                            }

                            try {
                                const result = await save({
                                    userId: agent?.id,
                                    all: !agent,
                                    period,
                                    effective_from: from || undefined,
                                    targets,
                                }).unwrap();
                                toast.success(result.message);
                                onDone();
                            } catch (error) {
                                const fields = fieldErrors(error);
                                setErrors(fields);

                                if (Object.keys(fields).length === 0) {
                                    toast.error(errorMessage(error));
                                }
                            }
                        }}
                    >
                        Save targets
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
                {columns.map((column) => (
                    <Field key={column.key} label={column.label}>
                        <Input
                            inputMode="decimal"
                            value={values[column.key] ?? ''}
                            onChange={(event) =>
                                setValues((current) => ({
                                    ...current,
                                    [column.key]: event.target.value,
                                }))
                            }
                        />
                    </Field>
                ))}
                <Field
                    label="Starting from"
                    hint={
                        period === 'monthly'
                            ? 'Empty: the first of this month.'
                            : 'Empty: today.'
                    }
                    error={errors.effective_from}
                >
                    <Input
                        type="date"
                        value={from}
                        onChange={(event) => setFrom(event.target.value)}
                    />
                </Field>
            </div>
        </ModalContent>
    );
}

function HistoryView({ agent }: { agent: Agent }) {
    const { data, isLoading } = useGetCrmKpiHistoryQuery(agent.id);

    return (
        <ModalContent
            title={`Target history: ${agent.name}`}
            description="Newest first."
        >
            {isLoading ? (
                <p className="text-sm text-slate-500">Loading...</p>
            ) : data && data.history.length > 0 ? (
                <ul className="max-h-96 space-y-2 overflow-y-auto">
                    {data.history.map((row) => (
                        <li
                            key={row.id}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                        >
                            <span>
                                <strong>{row.label}</strong>{' '}
                                <span className="text-xs text-slate-500">
                                    {row.period}
                                </span>
                            </span>
                            <span>
                                {row.value} · from{' '}
                                {formatDate(row.effective_from)}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-slate-500">
                    No targets have been set.
                </p>
            )}
        </ModalContent>
    );
}
