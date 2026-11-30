import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useDeleteCrmRoleMutation,
    useGetCrmPermissionsQuery,
    useGetCrmRolesQuery,
    useSaveCrmRoleMutation,
} from '@/api/endpoints/crm';
import type { CrmRole } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { useRun } from '@/hooks/useRun';

/** The matrix: what each CRM role can see and do. Ticking saves per role. */
export function RolesTab() {
    const run = useRun();
    const roles = useGetCrmRolesQuery();
    const permissions = useGetCrmPermissionsQuery();
    const [save, { isLoading: saving }] = useSaveCrmRoleMutation();
    const [remove] = useDeleteCrmRoleMutation();
    const [drafts, setDrafts] = useState<Record<number, string[]>>({});
    const [creating, setCreating] = useState(false);
    const [deleting, setDeleting] = useState<CrmRole | null>(null);

    if (roles.isError || permissions.isError) {
        return (
            <ErrorState
                title="Could not load roles"
                action={
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                            void roles.refetch();
                            void permissions.refetch();
                        }}
                    >
                        Try again
                    </Button>
                }
            />
        );
    }

    if (!roles.data || !permissions.data) {
        return <Skeleton className="h-64 w-full" />;
    }

    const effective = (role: CrmRole) => drafts[role.id] ?? role.permissions;

    const toggle = (role: CrmRole, name: string, on: boolean) => {
        const current = effective(role);
        const next = on
            ? [...new Set([...current, name])]
            : current.filter((item) => item !== name);
        const same =
            next.length === role.permissions.length &&
            next.every((item) => role.permissions.includes(item));

        setDrafts((all) => {
            const rest = { ...all };

            if (same) {
                delete rest[role.id];
            } else {
                rest[role.id] = next;
            }

            return rest;
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-2xl text-sm text-slate-500">
                    Tick what each CRM role can see and do, then save that role.
                    Changes apply on the person&apos;s next action.
                </p>
                <Button onClick={() => setCreating(true)}>
                    <Plus className="size-4" /> New role
                </Button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-max border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                            <th className="sticky left-0 z-10 min-w-64 bg-slate-50 p-3 text-left text-xs font-bold text-slate-500">
                                Permission
                            </th>
                            {roles.data.roles.map((role) => (
                                <th
                                    key={role.id}
                                    className="min-w-32 p-3 text-center align-bottom"
                                >
                                    <p className="text-xs font-bold text-slate-900">
                                        {role.name}
                                    </p>
                                    <p className="mb-2 text-[11px] font-normal text-slate-500">
                                        {role.members_count} member(s)
                                    </p>
                                    <div className="flex justify-center gap-1">
                                        <Button
                                            size="sm"
                                            disabled={!drafts[role.id]}
                                            loading={saving}
                                            onClick={async () => {
                                                try {
                                                    const result = await save({
                                                        id: role.id,
                                                        permissions:
                                                            drafts[role.id],
                                                    }).unwrap();
                                                    toast.success(
                                                        result.message,
                                                    );
                                                    setDrafts((all) => {
                                                        const rest = { ...all };
                                                        delete rest[role.id];

                                                        return rest;
                                                    });
                                                } catch (error) {
                                                    toast.error(
                                                        fieldErrors(error)
                                                            .permissions ??
                                                            errorMessage(error),
                                                    );
                                                }
                                            }}
                                        >
                                            Save
                                        </Button>
                                        {role.is_seeded ? null : (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                aria-label={`Delete ${role.name}`}
                                                onClick={() =>
                                                    setDeleting(role)
                                                }
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {permissions.data.groups.map((group) => (
                            <GroupRows
                                key={group.group}
                                group={group}
                                roles={roles.data.roles}
                                has={(role, name) =>
                                    effective(role).includes(name)
                                }
                                onToggle={toggle}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal open={creating} onOpenChange={setCreating}>
                {creating ? (
                    <NewRoleForm onDone={() => setCreating(false)} />
                ) : null}
            </Modal>

            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
                destructive
                title="Delete role?"
                description={
                    deleting
                        ? `"${deleting.name}" will be removed. Roles that members hold cannot be deleted.`
                        : ''
                }
                confirmLabel="Delete"
                onConfirm={async () => {
                    if (deleting && (await run(remove(deleting.id)))) {
                        setDeleting(null);
                    }
                }}
            />
        </div>
    );
}

function GroupRows({
    group,
    roles,
    has,
    onToggle,
}: {
    group: {
        group: string;
        permissions: Array<{ name: string; description: string }>;
    };
    roles: CrmRole[];
    has: (role: CrmRole, name: string) => boolean;
    onToggle: (role: CrmRole, name: string, on: boolean) => void;
}) {
    return (
        <>
            <tr className="bg-slate-50/70">
                <td
                    colSpan={roles.length + 1}
                    className="sticky left-0 px-3 py-2 text-[11px] font-bold tracking-wide text-slate-500 uppercase"
                >
                    {group.group}
                </td>
            </tr>
            {group.permissions.map((permission) => (
                <tr key={permission.name} className="border-t border-slate-100">
                    <td className="sticky left-0 z-10 bg-white p-3">
                        <p className="font-semibold text-slate-900">
                            {permission.description}
                        </p>
                        <p className="text-[11px] text-slate-400">
                            {permission.name}
                        </p>
                    </td>
                    {roles.map((role) => (
                        <td key={role.id} className="p-3 text-center">
                            <Checkbox
                                aria-label={`${role.name}: ${permission.description}`}
                                checked={has(role, permission.name)}
                                onCheckedChange={(checked) =>
                                    onToggle(
                                        role,
                                        permission.name,
                                        checked === true,
                                    )
                                }
                            />
                        </td>
                    ))}
                </tr>
            ))}
        </>
    );
}

function NewRoleForm({ onDone }: { onDone: () => void }) {
    const [save, { isLoading }] = useSaveCrmRoleMutation();
    const [name, setName] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    return (
        <ModalContent
            title="New CRM role"
            description="It starts with CRM access only. Tick its permissions in the matrix afterwards."
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        type="submit"
                        form="crm-role-form"
                        loading={isLoading}
                    >
                        Create
                    </Button>
                </>
            }
        >
            <form
                id="crm-role-form"
                className="space-y-4 pt-1"
                onSubmit={async (event) => {
                    event.preventDefault();

                    try {
                        const result = await save({
                            name,
                            permissions: ['crm.access'],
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
                <Field label="Role name" required error={errors.name}>
                    <Input
                        value={name}
                        placeholder="Team Lead"
                        onChange={(event) => setName(event.target.value)}
                    />
                </Field>
            </form>
        </ModalContent>
    );
}
