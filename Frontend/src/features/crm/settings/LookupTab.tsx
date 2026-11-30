import {
    ArrowDown,
    ArrowUp,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useDeleteCrmLookupMutation,
    useGetCrmLookupQuery,
    useReorderCrmLookupMutation,
    useSaveCrmLookupMutation,
} from '@/api/endpoints/crm';
import type { CrmAppliesTo, CrmLookupRow } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable, type Column } from '@/components/ui/data-table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useRun } from '@/hooks/useRun';

import { lookupConfig } from './lookups';
import type { LookupConfig } from './lookups';
import type { CrmLookupSlug } from '@/api/crm-types';

const DEFAULT_COLOR = '#64748b';

const APPLIES_LABEL: Record<CrmAppliesTo, string> = {
    call: 'Call',
    visit: 'Visit',
    both: 'Call & Visit',
};

type Filter = 'all' | 'call' | 'visit';

/** One dynamic list of CRM Settings: add, edit, reorder, activate and delete values. */
export function LookupTab({ slug }: { slug: CrmLookupSlug }) {
    const config = lookupConfig(slug);
    const run = useRun();
    const { data, isLoading, isError, refetch } = useGetCrmLookupQuery(slug);
    const [editing, setEditing] = useState<CrmLookupRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<CrmLookupRow | null>(null);
    const [filter, setFilter] = useState<Filter>('all');
    const [remove] = useDeleteCrmLookupMutation();
    const [save] = useSaveCrmLookupMutation();
    const [reorder, { isLoading: reordering }] = useReorderCrmLookupMutation();
    const items = data?.items;
    const rows = items?.filter(
        (row) =>
            filter === 'all' ||
            !row.applies_to ||
            row.applies_to === 'both' ||
            row.applies_to === filter,
    );

    const move = (id: number, by: -1 | 1) => {
        if (!items) {
            return;
        }

        const ids = items.map((row) => row.id);
        const index = ids.indexOf(id);
        [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
        void run(reorder({ slug, ids }));
    };

    const columns: Column<CrmLookupRow>[] = [
        {
            key: 'name',
            header: config.tab.replace(/s$/, ''),
            primary: true,
            cell: (row) => (
                <div className="flex items-center gap-2.5">
                    {config.color ? (
                        <span
                            aria-hidden
                            className="size-3 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color }}
                        />
                    ) : null}
                    <span className="font-bold text-slate-900">{row.name}</span>
                    {row.key ? <Badge tone="neutral">System</Badge> : null}
                </div>
            ),
        },
        ...(config.appliesTo
            ? [
                  {
                      key: 'applies',
                      header: 'For',
                      cell: (row: CrmLookupRow) =>
                          row.applies_to ? APPLIES_LABEL[row.applies_to] : '',
                  },
              ]
            : []),
        ...(config.price
            ? [
                  {
                      key: 'price',
                      header: 'Price',
                      cell: (row: CrmLookupRow) => row.price ?? '–',
                  },
              ]
            : []),
        ...(config.flags
            ? [
                  {
                      key: 'flags',
                      header: 'Flags',
                      cell: (row: CrmLookupRow) => (
                          <div className="flex flex-wrap gap-1">
                              {config
                                  .flags!.filter((flag) => row[flag.key])
                                  .map((flag) => (
                                      <Badge key={flag.key} tone="brand">
                                          {flag.label}
                                      </Badge>
                                  ))}
                          </div>
                      ),
                  },
              ]
            : []),
        {
            key: 'used',
            header: 'In use',
            cell: (row) => row.in_use_count,
        },
        {
            key: 'active',
            header: 'Active',
            cell: (row) => (
                <Switch
                    aria-label={`${row.name} active`}
                    checked={row.is_active}
                    onClick={(event) => event.stopPropagation()}
                    onCheckedChange={(checked) =>
                        void run(
                            save({
                                slug,
                                id: row.id,
                                name: row.name,
                                applies_to: row.applies_to,
                                is_active: checked,
                            }),
                        )
                    }
                />
            ),
        },
        {
            key: 'actions',
            header: '',
            className: 'w-32',
            cell: (row) => {
                const index = items?.findIndex((r) => r.id === row.id) ?? 0;

                return (
                    <div
                        className="flex items-center justify-end gap-1"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Move ${row.name} up`}
                            disabled={index === 0 || reordering}
                            onClick={() => move(row.id, -1)}
                        >
                            <ArrowUp className="size-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Move ${row.name} down`}
                            disabled={
                                index === (items?.length ?? 1) - 1 || reordering
                            }
                            onClick={() => move(row.id, 1)}
                        >
                            <ArrowDown className="size-4" />
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Actions for ${row.name}`}
                                >
                                    <MoreHorizontal className="size-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem
                                    onSelect={() => setEditing(row)}
                                >
                                    <Pencil className="size-4" /> Edit
                                </DropdownMenuItem>
                                {row.key ? null : (
                                    <DropdownMenuItem
                                        destructive
                                        onSelect={() => setDeleting(row)}
                                    >
                                        <Trash2 className="size-4" /> Delete
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                );
            },
        },
    ];

    if (isError) {
        return (
            <ErrorState
                title={`Could not load ${config.tab.toLowerCase()}`}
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
                    {config.description}
                </p>
                <div className="flex items-center gap-2">
                    {config.appliesTo ? (
                        <Select
                            aria-label="Show statuses for"
                            value={filter}
                            onValueChange={(value) =>
                                setFilter(value as Filter)
                            }
                            options={[
                                { value: 'all', label: 'All' },
                                { value: 'call', label: 'Call' },
                                { value: 'visit', label: 'Visit' },
                            ]}
                            className="w-28"
                        />
                    ) : null}
                    <Button onClick={() => setEditing('new')}>
                        <Plus className="size-4" /> Add {config.singular}
                    </Button>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={rows}
                rowKey={(row) => row.id}
                loading={isLoading}
                emptyTitle={`No ${config.tab.toLowerCase()} yet`}
            />

            <Modal
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                {editing ? (
                    <LookupForm
                        key={editing === 'new' ? 'new' : editing.id}
                        config={config}
                        row={editing === 'new' ? null : editing}
                        onDone={() => setEditing(null)}
                    />
                ) : null}
            </Modal>

            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
                destructive
                title={`Delete ${config.singular}?`}
                description={
                    deleting
                        ? deleting.in_use_count > 0
                            ? `"${deleting.name}" is used by ${deleting.in_use_count} record(s) and cannot be deleted. Deactivate it instead.`
                            : `"${deleting.name}" will be removed.`
                        : ''
                }
                confirmLabel="Delete"
                onConfirm={async () => {
                    if (
                        deleting &&
                        (await run(remove({ slug, id: deleting.id })))
                    ) {
                        setDeleting(null);
                    }
                }}
            />
        </div>
    );
}

function LookupForm({
    config,
    row,
    onDone,
}: {
    config: LookupConfig;
    row: CrmLookupRow | null;
    onDone: () => void;
}) {
    const [save, { isLoading }] = useSaveCrmLookupMutation();
    const [name, setName] = useState(row?.name ?? '');
    const [color, setColor] = useState(row?.color ?? DEFAULT_COLOR);
    const [appliesTo, setAppliesTo] = useState<CrmAppliesTo>(
        row?.applies_to ?? 'call',
    );
    const [price, setPrice] = useState(row?.price ?? '');
    const [flags, setFlags] = useState<Record<string, boolean>>(() =>
        Object.fromEntries(
            (config.flags ?? []).map((flag) => [
                flag.key,
                Boolean(row?.[flag.key]),
            ]),
        ),
    );
    const [errors, setErrors] = useState<Record<string, string>>({});
    const formId = `crm-${config.slug}-form`;

    return (
        <ModalContent
            title={`${row ? 'Edit' : 'Add'} ${config.singular}`}
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button type="submit" form={formId} loading={isLoading}>
                        Save
                    </Button>
                </>
            }
        >
            <form
                id={formId}
                className="space-y-4 pt-1"
                onSubmit={async (event) => {
                    event.preventDefault();

                    try {
                        const result = await save({
                            slug: config.slug,
                            id: row?.id,
                            name,
                            ...(config.color ? { color } : {}),
                            ...(config.appliesTo
                                ? { applies_to: appliesTo }
                                : {}),
                            ...(config.price
                                ? { price: price === '' ? null : price }
                                : {}),
                            ...flags,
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
                <Field label="Name" required error={errors.name}>
                    <Input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                    />
                </Field>

                {config.appliesTo ? (
                    <Field label="Used for" error={errors.applies_to}>
                        <Select
                            value={appliesTo}
                            onValueChange={(value) =>
                                setAppliesTo(value as CrmAppliesTo)
                            }
                            options={[
                                { value: 'call', label: 'Call' },
                                { value: 'visit', label: 'Visit' },
                                { value: 'both', label: 'Call & Visit' },
                            ]}
                        />
                    </Field>
                ) : null}

                {config.color ? (
                    <Field label="Colour" error={errors.color}>
                        <div className="flex items-center gap-3">
                            <input
                                type="color"
                                aria-label="Colour"
                                value={color}
                                onChange={(event) =>
                                    setColor(event.target.value)
                                }
                                className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                            />
                            <span className="text-sm text-slate-500">
                                {color}
                            </span>
                        </div>
                    </Field>
                ) : null}

                {config.price ? (
                    <Field
                        label="Price"
                        hint="Optional, only a hint when closing a sale."
                        error={errors.price}
                    >
                        <Input
                            inputMode="decimal"
                            value={price}
                            onChange={(event) => setPrice(event.target.value)}
                        />
                    </Field>
                ) : null}

                {config.flags?.map((flag) => (
                    <div
                        key={flag.key}
                        className="flex items-start justify-between gap-4"
                    >
                        <div>
                            <p className="text-sm font-bold text-slate-900">
                                {flag.label}
                            </p>
                            <p className="text-xs text-slate-500">
                                {flag.hint}
                            </p>
                            {errors[flag.key] ? (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors[flag.key]}
                                </p>
                            ) : null}
                        </div>
                        <Switch
                            aria-label={flag.label}
                            checked={flags[flag.key]}
                            onCheckedChange={(checked) =>
                                setFlags((current) => ({
                                    ...current,
                                    [flag.key]: checked,
                                }))
                            }
                        />
                    </div>
                ))}
            </form>
        </ModalContent>
    );
}
