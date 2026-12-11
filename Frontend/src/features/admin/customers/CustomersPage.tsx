import { MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import {
    useDeleteProjectCustomerMutation,
    useGetAllProjectCustomersQuery,
} from '@/api/endpoints/ongoingTasks';
import type { ProjectCustomerRow } from '@/api/ongoing-types';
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
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { PageHeader } from '@/features/admin/org/shared';
import { CustomerModal } from '@/features/ongoing/CustomerModal';
import { usePermissions } from '@/hooks/usePermissions';
import { useRun } from '@/hooks/useRun';
import { useUrlParams } from '@/hooks/useUrlParams';
import { formatDate } from '@/lib/date';

/**
 * The customers (tenants) of our own SaaS projects: who they are, which project they belong
 * to, and how many ongoing tasks each raised. Added here or from the ongoing task form.
 */
export function CustomersPage() {
    const { can } = usePermissions();
    const run = useRun();
    const canCreate = can('customers.create');
    const canUpdate = can('customers.update');
    const canDelete = can('customers.delete');
    const { params, set, reset } = useUrlParams();
    const search = params.get('search') ?? '';
    const projectId = params.get('project_id') ?? '';
    const page = Number(params.get('page') ?? 1);
    const [draft, setDraft] = useState(search);
    const { data, isLoading, isError, refetch } =
        useGetAllProjectCustomersQuery({
            search: search || undefined,
            project_id: projectId || undefined,
            page,
        });
    const [editing, setEditing] = useState<ProjectCustomerRow | 'new' | null>(
        null,
    );
    const [deleting, setDeleting] = useState<ProjectCustomerRow | null>(null);
    const [remove] = useDeleteProjectCustomerMutation();

    useEffect(() => {
        if (draft === search) {
            return;
        }

        const timer = window.setTimeout(
            () => set({ search: draft.trim() || null }),
            400,
        );

        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draft]);

    const columns: Column<ProjectCustomerRow>[] = [
        {
            key: 'name',
            header: 'Customer',
            primary: true,
            cell: (customer) => (
                <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-slate-900">
                        {customer.name}
                    </p>
                    {customer.company_name ? (
                        <p className="truncate text-[11px] font-normal text-slate-500">
                            {customer.company_name}
                        </p>
                    ) : null}
                </div>
            ),
        },
        {
            key: 'contact',
            header: 'Contact',
            cell: (customer) =>
                customer.email || customer.phone ? (
                    <div className="min-w-0 text-[11px]">
                        {customer.email ? (
                            <p className="truncate">{customer.email}</p>
                        ) : null}
                        {customer.phone ? (
                            <p className="truncate text-slate-500">
                                {customer.phone}
                            </p>
                        ) : null}
                    </div>
                ) : (
                    <span className="text-[11px] text-slate-400">—</span>
                ),
        },
        {
            key: 'project',
            header: 'Project',
            cell: (customer) =>
                customer.project ? (
                    <Link
                        to={`/admin/projects/${customer.project.id}?tab=ongoing`}
                        className="text-[11px] font-bold text-brand-600 hover:underline"
                    >
                        {customer.project.name}{' '}
                        <span className="font-normal text-slate-500">
                            {customer.project.project_code}
                        </span>
                    </Link>
                ) : null,
        },
        {
            key: 'tasks',
            header: 'Tasks',
            cell: (customer) =>
                customer.tasks_count > 0 ? (
                    <Link
                        to={`/admin/ongoing-tasks?customer_id=${customer.id}&project_id=${customer.project?.id ?? ''}`}
                        className="text-[11px] font-bold text-brand-600 hover:underline"
                    >
                        {customer.tasks_count}
                    </Link>
                ) : (
                    <span className="text-[11px] text-slate-400">0</span>
                ),
        },
        {
            key: 'created',
            header: 'Added',
            hideOnMobile: true,
            cell: (customer) => (
                <span className="text-[11px]">
                    {formatDate(customer.created_at)}
                </span>
            ),
        },
        {
            key: 'actions',
            header: '',
            className: 'w-12',
            cell: (customer) =>
                canUpdate || canDelete ? (
                    <div onClick={(event) => event.stopPropagation()}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Actions for ${customer.name}`}
                                >
                                    <MoreHorizontal className="size-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                {canUpdate ? (
                                    <DropdownMenuItem
                                        onSelect={() => setEditing(customer)}
                                    >
                                        <Pencil className="size-4" /> Edit
                                    </DropdownMenuItem>
                                ) : null}
                                {canDelete ? (
                                    <DropdownMenuItem
                                        destructive
                                        onSelect={() => setDeleting(customer)}
                                    >
                                        <Trash2 className="size-4" /> Delete
                                    </DropdownMenuItem>
                                ) : null}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                ) : null,
        },
    ];

    if (isError) {
        return (
            <ErrorState
                title="Could not load customers"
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

    const projects = data?.meta.projects ?? [];
    const active = Number(Boolean(search)) + Number(Boolean(projectId));

    return (
        <div className="space-y-5">
            <PageHeader
                title="Customers"
                description={
                    data
                        ? `${data.meta.total} customer(s) of our SaaS projects`
                        : undefined
                }
                action={
                    canCreate ? (
                        <Button onClick={() => setEditing('new')}>
                            <Plus className="size-4" /> Add customer
                        </Button>
                    ) : null
                }
            />
            <FilterBar
                activeCount={active}
                onReset={() => {
                    setDraft('');
                    reset();
                }}
            >
                <Field label="Project" className="lg:w-60">
                    <Select
                        density="compact"
                        value={projectId || 'all'}
                        onValueChange={(value) =>
                            set({
                                project_id: value === 'all' ? null : value,
                                page: null,
                            })
                        }
                        options={[
                            { value: 'all', label: 'All projects' },
                            ...projects.map((project) => ({
                                value: String(project.id),
                                label: `${project.name} (${project.project_code})`,
                            })),
                        ]}
                    />
                </Field>
                <Field label="Search" className="lg:ml-auto lg:w-72">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            density="compact"
                            className="pl-9"
                            placeholder="Name, company, email or phone"
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                        />
                    </div>
                </Field>
            </FilterBar>
            <DataTable
                columns={columns}
                rows={data?.items}
                rowKey={(customer) => customer.id}
                loading={isLoading}
                emptyTitle={
                    active > 0
                        ? 'No customer matches these filters'
                        : 'No customers yet'
                }
                emptyDescription={
                    active > 0
                        ? undefined
                        : 'Add a customer here, or from the ongoing task form.'
                }
            />
            {data ? (
                <Pagination
                    page={data.meta.current_page}
                    pageCount={data.meta.last_page}
                    total={data.meta.total}
                    onPageChange={(next) => set({ page: String(next) })}
                />
            ) : null}

            <CustomerModal
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
                projectId={
                    editing && editing !== 'new'
                        ? editing.project?.id
                        : undefined
                }
                projects={editing === 'new' ? projects : undefined}
                scope="manage"
                customer={editing === 'new' ? null : editing}
                onSaved={() => undefined}
            />

            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
                destructive
                title="Delete customer?"
                description={
                    deleting
                        ? `"${deleting.name}" is removed from the list. Their ${deleting.tasks_count} task(s) keep the name.`
                        : ''
                }
                confirmLabel="Delete"
                onConfirm={async () => {
                    if (
                        deleting &&
                        (await run(remove(deleting.id), 'Customer removed.'))
                    ) {
                        setDeleting(null);
                    }
                }}
            />
        </div>
    );
}
