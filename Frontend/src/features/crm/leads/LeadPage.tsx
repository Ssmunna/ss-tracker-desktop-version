import { ArrowLeft, BellPlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import {
    useSetCrmSecondaryOwnerMutation,
    useTransferCrmLeadMutation,
    useDeleteCrmLeadMutation,
    useGetCrmBootstrapQuery,
    useGetCrmLeadQuery,
} from '@/api/endpoints/crm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import { ErrorState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useRun } from '@/hooks/useRun';
import { formatDate, formatDateTime } from '@/lib/date';

import { formatDuration } from './format';
import { FollowupText, PhoneLinks, StatusPill } from './shared';
import { ReminderForm } from './ReminderDialog';
import { Timeline } from './Timeline';
import { UpdatePanel } from './UpdatePanel';

function Info({
    label,
    value,
    updated,
}: {
    label: string;
    value?: string | null;
    updated?: { at: string | null; by: string | null };
}) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                {label}
            </dt>
            <dd className="text-sm break-words text-slate-900">
                {value || '–'}
            </dd>
            {updated?.at ? (
                <dd className="text-[11px] text-slate-400">
                    Updated {formatDateTime(updated.at)}
                    {updated.by ? ` by ${updated.by}` : ''}
                </dd>
            ) : null}
        </div>
    );
}

/** One lead: its info (read-only), the update panel for its owner, sales and the full history. */
export function CrmLeadPage() {
    const id = Number(useParams().leadId);
    const navigate = useNavigate();
    const run = useRun();
    const { data, isLoading, isError, refetch } = useGetCrmLeadQuery(id);
    const { data: lists } = useGetCrmBootstrapQuery();
    const [transfer, { isLoading: transferring }] =
        useTransferCrmLeadMutation();
    const [setSecondary, { isLoading: sharing }] =
        useSetCrmSecondaryOwnerMutation();
    const [remove] = useDeleteCrmLeadMutation();
    const [newPrimary, setNewPrimary] = useState<string>();
    const [secondaryPick, setSecondaryPick] = useState<string>();
    const [confirming, setTransferring] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [reminding, setReminding] = useState(false);

    if (isLoading) {
        return <Skeleton className="h-96 w-full" />;
    }

    if (isError || !data) {
        return (
            <ErrorState
                title="Could not open this lead"
                description="It may not exist, or it belongs to another agent."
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

    const { lead, activities, sales, reminders } = data;
    const agentOptions = (lists?.agents ?? [])
        .filter((a) => a.id !== lead.owner?.id)
        .map((a) => ({ value: String(a.id), label: a.name }));

    return (
        <div className="space-y-4">
            <Link
                to="/crm/leads"
                className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900"
            >
                <ArrowLeft className="size-4" /> All leads
            </Link>

            <Card className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-extrabold break-words text-slate-900">
                            {lead.business_name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-2">
                            {lead.lead_status ? (
                                <StatusPill
                                    name={lead.lead_status.name}
                                    color={lead.lead_status.color}
                                />
                            ) : null}
                            {lead.contact_status ? (
                                <StatusPill
                                    name={lead.contact_status.name}
                                    color={lead.contact_status.color}
                                />
                            ) : null}
                            <PhoneLinks lead={lead} />
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {lead.can.delete ? (
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Delete lead"
                                onClick={() => setDeleting(true)}
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        ) : null}
                    </div>
                </div>

                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Info
                        label="Owner name"
                        value={lead.owner_name}
                        updated={lead.contact_updates?.owner_name}
                    />
                    <Info
                        label="Manager name"
                        value={lead.manager_name}
                        updated={lead.contact_updates?.manager_name}
                    />
                    <Info
                        label="Manager number"
                        value={lead.manager_number}
                        updated={lead.contact_updates?.manager_number}
                    />
                    <Info label="Email" value={lead.email} />
                    <Info label="WhatsApp" value={lead.whatsapp_number} />
                    <Info label="Telegram" value={lead.telegram_number} />
                    <Info
                        label="Birth day"
                        value={lead.birthday && formatDate(lead.birthday)}
                    />
                    <Info label="Location" value={lead.location?.name} />
                    <Info label="Lead source" value={lead.lead_source?.name} />
                    <Info label="Industry" value={lead.industry?.name} />
                    <Info
                        label="Problem statement"
                        value={lead.problem_statement?.name}
                    />
                    <Info label="Agent" value={lead.owner?.name} />
                    <Info
                        label="Created"
                        value={formatDateTime(lead.created_at)}
                    />
                    <Info
                        label="Last contact"
                        value={
                            lead.last_contacted_at
                                ? `${formatDateTime(lead.last_contacted_at)}${lead.last_call_duration ? ` · ${formatDuration(lead.last_call_duration)}` : ''}`
                                : null
                        }
                    />
                    <div className="min-w-0">
                        <dt className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                            Follow-up
                        </dt>
                        <dd className="text-sm">
                            <FollowupText lead={lead} />
                        </dd>
                    </div>
                    <Info label="Sales value" value={lead.sales_value} />
                </dl>
                {lead.can.share ? (
                    <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <p className="text-sm font-bold text-slate-900">
                                Primary owner: {lead.owner?.name ?? '–'}
                            </p>
                            <p className="text-xs text-slate-500">
                                Gets every KPI of this lead. Transferring it
                                moves the KPI to the new owner.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    aria-label="Transfer primary owner to"
                                    className="w-52"
                                    value={newPrimary}
                                    onValueChange={setNewPrimary}
                                    placeholder="Transfer to..."
                                    options={agentOptions}
                                />
                                <Button
                                    variant="outline"
                                    disabled={!newPrimary}
                                    onClick={() => setTransferring(true)}
                                >
                                    Transfer
                                </Button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-bold text-slate-900">
                                Secondary owner:{' '}
                                {lead.secondary_owner?.name ?? 'None'}
                            </p>
                            <p className="text-xs text-slate-500">
                                Works this lead like the primary owner and sees
                                it in their leads. Every KPI stays with the
                                primary owner.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    aria-label="Secondary owner"
                                    className="w-52"
                                    value={secondaryPick}
                                    onValueChange={setSecondaryPick}
                                    placeholder="Choose an agent..."
                                    options={agentOptions}
                                />
                                <Button
                                    variant="outline"
                                    disabled={!secondaryPick}
                                    loading={sharing}
                                    onClick={async () => {
                                        if (
                                            await run(
                                                setSecondary({
                                                    id: lead.id,
                                                    user_id:
                                                        Number(secondaryPick),
                                                }),
                                            )
                                        ) {
                                            setSecondaryPick(undefined);
                                        }
                                    }}
                                >
                                    Set
                                </Button>
                                {lead.secondary_owner ? (
                                    <Button
                                        variant="ghost"
                                        loading={sharing}
                                        onClick={() =>
                                            void run(
                                                setSecondary({
                                                    id: lead.id,
                                                    user_id: null,
                                                }),
                                            )
                                        }
                                    >
                                        Remove
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    </div>
                ) : null}
                {lead.note ? (
                    <p className="rounded-xl bg-slate-50 p-3 text-sm break-words whitespace-pre-wrap text-slate-700">
                        {lead.note}
                    </p>
                ) : null}
            </Card>

            {lead.can.update ? (
                <UpdatePanel key={lead.id} lead={lead} />
            ) : (
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
                    Only {lead.owner?.name ?? 'the assigned agent'}
                    {lead.secondary_owner
                        ? ` and ${lead.secondary_owner.name}`
                        : ''}{' '}
                    can update this lead.
                </p>
            )}

            {lead.can.update ? (
                <Card className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-900">
                            My reminders
                        </h2>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setReminding(true)}
                        >
                            <BellPlus className="size-4" /> Set reminder
                        </Button>
                    </div>
                    {reminders.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            No reminders. Only you can see the ones you set.
                        </p>
                    ) : (
                        <ul className="space-y-2">
                            {reminders.map((reminder) => (
                                <li
                                    key={reminder.id}
                                    className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                                >
                                    <span
                                        className={
                                            reminder.is_due
                                                ? 'font-bold text-red-600'
                                                : 'font-semibold text-slate-900'
                                        }
                                    >
                                        {formatDateTime(reminder.remind_at)}
                                        {reminder.is_due ? ' · due' : ''}
                                    </span>
                                    <span className="text-slate-600">
                                        {reminder.note ?? ''}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            ) : null}

            <Modal open={reminding} onOpenChange={setReminding}>
                {reminding ? (
                    <ReminderForm
                        leadId={lead.id}
                        businessName={lead.business_name}
                        onDone={() => setReminding(false)}
                    />
                ) : null}
            </Modal>

            {sales.length > 0 ? (
                <Card className="space-y-3">
                    <h2 className="text-base font-bold text-slate-900">
                        Sales
                    </h2>
                    <ul className="space-y-2">
                        {sales.map((sale) => (
                            <li
                                key={sale.id}
                                className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                            >
                                <span className="font-bold text-slate-900">
                                    {sale.amount}
                                </span>
                                <span className="text-slate-600">
                                    {sale.items
                                        .map(
                                            (item) =>
                                                `${item.quantity} × ${item.product}`,
                                        )
                                        .join(', ') || 'No products listed'}
                                </span>
                                <span className="text-xs text-slate-400">
                                    {formatDateTime(sale.closed_at)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </Card>
            ) : null}

            <Card className="space-y-4">
                <h2 className="text-base font-bold text-slate-900">History</h2>
                <Timeline activities={activities} />
            </Card>

            <ConfirmDialog
                open={confirming}
                onOpenChange={setTransferring}
                title="Transfer the primary owner?"
                description={`${
                    lists?.agents.find((a) => String(a.id) === newPrimary)
                        ?.name ?? 'The new owner'
                } becomes the primary owner of "${lead.business_name}" and gets every KPI of it from now on.`}
                confirmLabel="Transfer"
                loading={transferring}
                onConfirm={async () => {
                    if (
                        await run(
                            transfer({
                                id: lead.id,
                                assigned_to: Number(newPrimary),
                            }),
                        )
                    ) {
                        setTransferring(false);
                        setNewPrimary(undefined);
                    }
                }}
            />

            <ConfirmDialog
                open={deleting}
                onOpenChange={setDeleting}
                destructive
                title="Delete this lead?"
                description={`"${lead.business_name}" will be removed from the CRM. Its phone number stays reserved.`}
                confirmLabel="Delete"
                onConfirm={async () => {
                    if (await run(remove(lead.id))) {
                        navigate('/crm/leads', { replace: true });
                    }
                }}
            />
        </div>
    );
}
