import {
    CheckCircle2,
    Download,
    FileSpreadsheet,
    Loader2,
    Upload,
    XCircle,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { errorMessage } from '@/api/baseApi';
import {
    useConfirmCrmImportMutation,
    useGetCrmBootstrapQuery,
    useGetCrmImportQuery,
    useGetCrmImportsQuery,
    usePreviewCrmImportMutation,
} from '@/api/endpoints/crm';
import type { CrmImport } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { PageHeader } from '@/features/admin/org/shared';
import { downloadFile } from '@/lib/download';
import { formatDateTime } from '@/lib/date';
import { cn } from '@/lib/utils';

const STEPS = ['Upload', 'Preview', 'Agent', 'Result'] as const;

const download = (path: string, name: string) =>
    void downloadFile(path, name).catch((error: Error) =>
        toast.error(error.message),
    );

/** Import leads from a CSV or Excel file: upload, check the preview, pick the agent, import. */
export function CrmImportPage() {
    const input = useRef<HTMLInputElement>(null);
    const { data: lists } = useGetCrmBootstrapQuery();
    const history = useGetCrmImportsQuery();
    const [preview, { isLoading: uploading }] = usePreviewCrmImportMutation();
    const [confirm, { isLoading: confirming }] = useConfirmCrmImportMutation();
    const [importId, setImportId] = useState<number>();
    const [agent, setAgent] = useState<string>();
    const [dragging, setDragging] = useState(false);
    // Polls while the server works through the file.
    const [polling, setPolling] = useState(false);
    const current = useGetCrmImportQuery(importId ?? 0, {
        skip: importId === undefined,
        pollingInterval: polling ? 2000 : 0,
    });
    const item = current.data?.import;
    const working = item?.status === 'queued' || item?.status === 'processing';
    const finished = item?.status === 'completed' || item?.status === 'failed';
    const step = !item ? 0 : finished || working ? 3 : agent ? 2 : 1;

    if (polling !== working) {
        setPolling(working);
    }

    const upload = async (file: File | undefined) => {
        if (!file) {
            return;
        }

        try {
            const result = await preview(file).unwrap();
            setImportId(result.import.id);
            setAgent(undefined);
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const start = async () => {
        if (!item || !agent) {
            return;
        }

        try {
            await confirm({ id: item.id, assigned_to: Number(agent) }).unwrap();
            setPolling(true);
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const reset = () => {
        setImportId(undefined);
        setAgent(undefined);

        if (input.current) {
            input.current.value = '';
        }
    };

    const columns: Column<CrmImport>[] = [
        {
            key: 'file',
            header: 'File',
            primary: true,
            cell: (row) => (
                <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">
                        {row.original_name}
                    </p>
                    <p className="text-xs text-slate-500">
                        {row.uploader} · {formatDateTime(row.created_at)}
                    </p>
                </div>
            ),
        },
        { key: 'agent', header: 'Agent', cell: (row) => row.agent ?? '–' },
        {
            key: 'status',
            header: 'Status',
            cell: (row) => <StatusBadge status={row.status} />,
        },
        {
            key: 'imported',
            header: 'Imported',
            cell: (row) => row.imported_rows,
        },
        {
            key: 'dups',
            header: 'Duplicates',
            cell: (row) => row.skipped_duplicates,
        },
        { key: 'failed', header: 'Rejected', cell: (row) => row.failed_rows },
        {
            key: 'errors',
            header: '',
            cell: (row) =>
                row.has_error_file ? (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                            download(
                                `/crm/imports/${row.id}/errors`,
                                `crm-import-${row.id}-errors.csv`,
                            )
                        }
                    >
                        <Download className="size-4" /> Errors
                    </Button>
                ) : null,
        },
    ];

    return (
        <div className="space-y-5">
            <PageHeader
                title="Import leads"
                description="Upload a CSV or Excel file. One agent owns every lead in the file."
            />

            <Card className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">
                    Before you upload
                </h2>
                <p className="text-sm text-slate-600">
                    Download the template, fill it in and upload it here. It has
                    every lead column. Industry, location, lead source, problem
                    statement, lead status and call / visit status are dropdowns
                    of today&apos;s values (also listed on its Reference sheet),
                    so they always match the system. Only phone number and
                    business name are required; anything you leave empty gets
                    its default. Download it again whenever you add a new
                    industry, location, source or status in Settings.
                </p>
                <div>
                    <Button
                        onClick={() =>
                            download(
                                '/crm/imports/template',
                                'crm-leads-template.xlsx',
                            )
                        }
                    >
                        <Download className="size-4" /> Download template
                        (Excel)
                    </Button>
                </div>
            </Card>

            <ol className="flex flex-wrap gap-2" aria-label="Steps">
                {STEPS.map((label, index) => (
                    <li
                        key={label}
                        aria-current={index === step ? 'step' : undefined}
                        className={cn(
                            'rounded-full px-3 py-1 text-xs font-bold',
                            index === step
                                ? 'bg-brand-100 text-brand-600'
                                : index < step
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500',
                        )}
                    >
                        {index + 1}. {label}
                    </li>
                ))}
            </ol>

            {!item ? (
                <Card
                    className={cn(
                        'flex flex-col items-center gap-3 border-2 border-dashed py-10 text-center',
                        dragging && 'border-brand bg-brand-50',
                    )}
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        void upload(event.dataTransfer.files[0]);
                    }}
                >
                    <FileSpreadsheet className="size-10 text-slate-400" />
                    <p className="text-sm text-slate-600">
                        Drop a .csv or .xlsx file here (up to 5 MB and 10,000
                        rows)
                    </p>
                    <input
                        ref={input}
                        type="file"
                        accept=".csv,.xlsx"
                        aria-label="Leads file"
                        className="sr-only"
                        onChange={(event) =>
                            void upload(event.target.files?.[0])
                        }
                    />
                    <Button
                        loading={uploading}
                        onClick={() => input.current?.click()}
                    >
                        <Upload className="size-4" /> Choose file
                    </Button>
                </Card>
            ) : null}

            {item && !working && !finished ? (
                <PreviewCard
                    item={item}
                    agents={lists?.agents ?? []}
                    agent={agent}
                    onAgent={setAgent}
                    onCancel={reset}
                    onConfirm={() => void start()}
                    confirming={confirming}
                />
            ) : null}

            {item && (working || finished) ? (
                <ResultCard item={item} working={working} onAnother={reset} />
            ) : null}

            <div className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">
                    Past imports
                </h2>
                <DataTable
                    columns={columns}
                    rows={history.data?.imports}
                    rowKey={(row) => row.id}
                    loading={history.isLoading}
                    emptyTitle="No imports yet"
                />
            </div>
        </div>
    );
}

function StatusBadge({ status }: { status: CrmImport['status'] }) {
    const tone = {
        previewed: 'neutral',
        queued: 'info',
        processing: 'info',
        completed: 'success',
        failed: 'danger',
    } as const;

    return (
        <Badge tone={tone[status]} className="capitalize">
            {status}
        </Badge>
    );
}

function Notice({
    title,
    values,
    tone,
    children,
}: {
    title: string;
    values: Record<string, number>;
    tone: 'warning' | 'danger';
    children?: React.ReactNode;
}) {
    const entries = Object.entries(values);

    if (entries.length === 0) {
        return null;
    }

    return (
        <div
            className={cn(
                'space-y-1 rounded-xl border p-3 text-sm',
                tone === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-red-200 bg-red-50 text-red-900',
            )}
        >
            <p className="font-bold">{title}</p>
            <p>
                {entries
                    .map(([name, count]) => `${name}: ${count} row(s)`)
                    .join(' · ')}
            </p>
            {children}
        </div>
    );
}

function PreviewCard({
    item,
    agents,
    agent,
    onAgent,
    onCancel,
    onConfirm,
    confirming,
}: {
    item: CrmImport;
    agents: Array<{ id: number; name: string }>;
    agent: string | undefined;
    onAgent: (value: string) => void;
    onCancel: () => void;
    onConfirm: () => void;
    confirming: boolean;
}) {
    const summary = item.summary;
    const unknown = Object.assign(
        {},
        ...Object.entries(summary?.unknown ?? {}).map(([column, values]) =>
            Object.fromEntries(
                Object.entries(values).map(([name, count]) => [
                    `${column.replace('_', ' ')} "${name}"`,
                    count,
                ]),
            ),
        ),
    ) as Record<string, number>;

    return (
        <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                    {item.original_name}
                </h2>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                    <Badge tone="success">{item.valid_rows} to import</Badge>
                    <Badge tone="warning">
                        {item.skipped_duplicates} duplicate
                    </Badge>
                    <Badge tone="danger">{item.failed_rows} rejected</Badge>
                </div>
            </div>

            <Notice
                tone="warning"
                title="These industries are not in the list. Those leads will go to No Industry."
                values={summary?.to_none.industry ?? {}}
            >
                <p className="text-xs">
                    To sort them, add the industry in{' '}
                    <Link
                        className="underline"
                        to="/crm/settings?tab=industries"
                    >
                        Settings
                    </Link>{' '}
                    and upload again.
                </p>
            </Notice>
            <Notice
                tone="warning"
                title="These locations are not in the list. Those leads will be imported without a location."
                values={summary?.to_none.location ?? {}}
            >
                <p className="text-xs">
                    To sort them, add the location in{' '}
                    <Link
                        className="underline"
                        to="/crm/settings?tab=locations"
                    >
                        Settings
                    </Link>{' '}
                    and upload again.
                </p>
            </Notice>
            <Notice
                tone="warning"
                title="These lead sources are not in the list. Those leads will go to No Source."
                values={summary?.to_none.lead_source ?? {}}
            />
            <Notice
                tone="danger"
                title="These values do not exist, so their rows are rejected."
                values={unknown}
            >
                <button
                    type="button"
                    className="text-xs underline"
                    onClick={() =>
                        download(
                            '/crm/imports/template',
                            'crm-leads-template.xlsx',
                        )
                    }
                >
                    Download the latest template to see the allowed values
                </button>
            </Notice>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-max text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                            <th className="p-2">Row</th>
                            <th className="p-2">Business</th>
                            <th className="p-2">Phone</th>
                            <th className="p-2">Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        {summary?.sample.map((row) => (
                            <tr
                                key={row.row}
                                className="border-t border-slate-100"
                            >
                                <td className="p-2 text-slate-500">
                                    {row.row}
                                </td>
                                <td className="p-2 font-semibold">
                                    {row.business_name}
                                </td>
                                <td className="p-2">{row.phone}</td>
                                <td className="p-2">
                                    {row.status === 'valid' ? (
                                        <span className="text-emerald-700">
                                            Will import
                                        </span>
                                    ) : (
                                        <span
                                            className={
                                                row.status === 'duplicate'
                                                    ? 'text-amber-700'
                                                    : 'text-red-700'
                                            }
                                        >
                                            {row.errors.join(' ')}
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {item.total_rows > (summary?.sample.length ?? 0) ? (
                <p className="text-xs text-slate-500">
                    Showing the first {summary?.sample.length} of{' '}
                    {item.total_rows} rows.
                </p>
            ) : null}

            <div className="flex flex-wrap items-end gap-3">
                <Field
                    label="Agent who will own these leads"
                    required
                    className="w-64"
                >
                    <Select
                        value={agent}
                        onValueChange={onAgent}
                        placeholder="Select an agent"
                        options={agents.map((a) => ({
                            value: String(a.id),
                            label: a.name,
                        }))}
                    />
                </Field>
                <Button
                    disabled={!agent || item.valid_rows === 0}
                    loading={confirming}
                    onClick={onConfirm}
                >
                    Import {item.valid_rows} lead(s)
                </Button>
                <Button variant="secondary" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </Card>
    );
}

function ResultCard({
    item,
    working,
    onAnother,
}: {
    item: CrmImport;
    working: boolean;
    onAnother: () => void;
}) {
    return (
        <Card className="space-y-3">
            {working ? (
                <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Loader2 className="size-4 animate-spin" /> Importing{' '}
                    {item.original_name}...
                </p>
            ) : item.status === 'completed' ? (
                <p className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                    <CheckCircle2 className="size-5" /> Import finished
                </p>
            ) : (
                <p className="flex items-center gap-2 text-sm font-bold text-red-700">
                    <XCircle className="size-5" /> Import failed
                    {item.failure_message ? `: ${item.failure_message}` : ''}
                </p>
            )}
            {!working ? (
                <dl className="grid grid-cols-3 gap-3 text-center">
                    <div>
                        <dd className="text-2xl font-bold">
                            {item.imported_rows}
                        </dd>
                        <dt className="text-xs text-slate-500">Imported</dt>
                    </div>
                    <div>
                        <dd className="text-2xl font-bold">
                            {item.skipped_duplicates}
                        </dd>
                        <dt className="text-xs text-slate-500">
                            Duplicates skipped
                        </dt>
                    </div>
                    <div>
                        <dd className="text-2xl font-bold">
                            {item.failed_rows}
                        </dd>
                        <dt className="text-xs text-slate-500">Rejected</dt>
                    </div>
                </dl>
            ) : null}
            {!working ? (
                <div className="flex flex-wrap gap-2">
                    {item.has_error_file ? (
                        <Button
                            variant="outline"
                            onClick={() =>
                                download(
                                    `/crm/imports/${item.id}/errors`,
                                    `crm-import-${item.id}-errors.csv`,
                                )
                            }
                        >
                            <Download className="size-4" /> Download skipped
                            rows
                        </Button>
                    ) : null}
                    <Button asChild>
                        <Link to="/crm/leads">View leads</Link>
                    </Button>
                    <Button variant="secondary" onClick={onAnother}>
                        Import another file
                    </Button>
                </div>
            ) : null}
        </Card>
    );
}
