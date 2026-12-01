import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import {
    useAddCrmMemberMutation,
    useChangeCrmMemberMutation,
    useGetCrmCandidatesQuery,
    useGetCrmMembersQuery,
    useRemoveCrmMemberMutation,
} from '@/api/endpoints/crm';
import type { CrmMember } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { useRun } from '@/hooks/useRun';

/** Who is in the CRM and with which role. */
export function TeamTab() {
    const run = useRun();
    const { data, isLoading, isError, refetch } = useGetCrmMembersQuery();
    const [change] = useChangeCrmMemberMutation();
    const [adding, setAdding] = useState(false);
    const [removing, setRemoving] = useState<CrmMember | null>(null);
    const roleOptions = (data?.roles ?? []).map((role) => ({
        value: String(role.id),
        label: role.name,
    }));

    const columns: Column<CrmMember>[] = [
        {
            key: 'name',
            header: 'Member',
            primary: true,
            cell: (member) => (
                <div className="min-w-0">
                    <p className="font-bold text-slate-900">{member.name}</p>
                    <p className="truncate text-xs text-slate-500">
                        {member.email}
                    </p>
                </div>
            ),
        },
        {
            key: 'role',
            header: 'CRM role',
            cell: (member) => (
                <div onClick={(event) => event.stopPropagation()}>
                    <Select
                        aria-label={`CRM role of ${member.name}`}
                        value={member.role ? String(member.role.id) : undefined}
                        options={roleOptions}
                        className="w-44"
                        onValueChange={(value) =>
                            void run(
                                change({
                                    id: member.id,
                                    role_id: Number(value),
                                }),
                            )
                        }
                    />
                </div>
            ),
        },
        {
            key: 'agent',
            header: 'Type',
            cell: (member) =>
                member.is_agent ? (
                    <Badge tone="brand">Lead owner</Badge>
                ) : (
                    <Badge tone="neutral">Staff</Badge>
                ),
        },
        {
            key: 'leads',
            header: 'Leads',
            cell: (member) => member.leads_count,
        },
        {
            key: 'actions',
            header: '',
            className: 'w-16',
            cell: (member) => (
                <div
                    className="flex justify-end"
                    onClick={(event) => event.stopPropagation()}
                >
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${member.name} from the CRM`}
                        onClick={() => setRemoving(member)}
                    >
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            ),
        },
    ];

    if (isError) {
        return (
            <ErrorState
                title="Could not load the CRM team"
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
                    People who can use the CRM. Each person has one CRM role, on
                    top of their normal role. What the role can do is set in
                    Roles &amp; Permissions.
                </p>
                <Button onClick={() => setAdding(true)}>
                    <Plus className="size-4" /> Add member
                </Button>
            </div>

            <DataTable
                columns={columns}
                rows={data?.members}
                rowKey={(member) => member.id}
                loading={isLoading}
                emptyTitle="Nobody is in the CRM yet"
            />

            <Modal open={adding} onOpenChange={setAdding}>
                {adding ? (
                    <AddMemberForm
                        roles={roleOptions}
                        onDone={() => setAdding(false)}
                    />
                ) : null}
            </Modal>

            <Modal
                open={removing !== null}
                onOpenChange={(open) => !open && setRemoving(null)}
            >
                {removing ? (
                    <RemoveMemberForm
                        member={removing}
                        others={(data?.members ?? []).filter(
                            (member) =>
                                member.is_agent && member.id !== removing.id,
                        )}
                        onDone={() => setRemoving(null)}
                    />
                ) : null}
            </Modal>
        </div>
    );
}

function AddMemberForm({
    roles,
    onDone,
}: {
    roles: Array<{ value: string; label: string }>;
    onDone: () => void;
}) {
    const run = useRun();
    const [add, { isLoading }] = useAddCrmMemberMutation();
    const [search, setSearch] = useState('');
    const [userId, setUserId] = useState<string>();
    const [roleId, setRoleId] = useState<string>();
    const { data } = useGetCrmCandidatesQuery(search.trim());

    return (
        <ModalContent
            title="Add CRM member"
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        loading={isLoading}
                        disabled={!userId || !roleId}
                        onClick={async () => {
                            if (
                                await run(
                                    add({
                                        user_id: Number(userId),
                                        role_id: Number(roleId),
                                    }),
                                )
                            ) {
                                onDone();
                            }
                        }}
                    >
                        Add
                    </Button>
                </>
            }
        >
            <div className="space-y-4 pt-1">
                <Field label="Find a person">
                    <Input
                        value={search}
                        placeholder="Name or email"
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </Field>
                <Field label="Person" required>
                    <Select
                        value={userId}
                        onValueChange={setUserId}
                        placeholder="Select a person"
                        options={(data?.candidates ?? []).map((person) => ({
                            value: String(person.id),
                            label: `${person.name} (${person.email})`,
                        }))}
                    />
                </Field>
                <Field label="CRM role" required>
                    <Select
                        value={roleId}
                        onValueChange={setRoleId}
                        placeholder="Select a role"
                        options={roles}
                    />
                </Field>
            </div>
        </ModalContent>
    );
}

function RemoveMemberForm({
    member,
    others,
    onDone,
}: {
    member: CrmMember;
    others: CrmMember[];
    onDone: () => void;
}) {
    const run = useRun();
    const [remove, { isLoading }] = useRemoveCrmMemberMutation();
    const [reassignTo, setReassignTo] = useState<string>();
    const hasLeads = member.leads_count > 0;

    return (
        <ModalContent
            title={`Remove ${member.name}?`}
            description="They lose access to the CRM. Their normal account stays."
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        variant="destructive"
                        loading={isLoading}
                        disabled={hasLeads && !reassignTo}
                        onClick={async () => {
                            if (
                                await run(
                                    remove({
                                        id: member.id,
                                        reassign_to: reassignTo
                                            ? Number(reassignTo)
                                            : undefined,
                                    }),
                                )
                            ) {
                                onDone();
                            }
                        }}
                    >
                        Remove
                    </Button>
                </>
            }
        >
            {hasLeads ? (
                <Field label={`Give ${member.leads_count} lead(s) to`} required>
                    <Select
                        value={reassignTo}
                        onValueChange={setReassignTo}
                        placeholder="Select an agent"
                        options={others.map((agent) => ({
                            value: String(agent.id),
                            label: agent.name,
                        }))}
                    />
                </Field>
            ) : (
                <p className="text-sm text-slate-600">
                    {member.name} owns no leads.
                </p>
            )}
        </ModalContent>
    );
}
