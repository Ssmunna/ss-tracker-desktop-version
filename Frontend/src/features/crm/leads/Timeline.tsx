import {
    ArrowRight,
    BadgeDollarSign,
    BellRing,
    FilePlus2,
    Footprints,
    Pencil,
    Phone,
    Trash2,
    UserRoundCog,
    type LucideIcon,
} from 'lucide-react';

import type { CrmActivity, CrmActivityType } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/date';

import { formatDuration } from './format';

const META: Record<CrmActivityType, { label: string; icon: LucideIcon }> = {
    created: { label: 'Lead added', icon: FilePlus2 },
    imported: { label: 'Imported from file', icon: FilePlus2 },
    call: { label: 'Call', icon: Phone },
    visit: { label: 'Visit', icon: Footprints },
    updated: { label: 'Updated', icon: Pencil },
    sale: { label: 'Sale closed', icon: BadgeDollarSign },
    assigned: { label: 'Primary owner changed', icon: UserRoundCog },
    secondary_owner: { label: 'Secondary owner', icon: UserRoundCog },
    reminder_set: { label: 'Reminder set', icon: BellRing },
    deleted: { label: 'Deleted', icon: Trash2 },
    restored: { label: 'Restored', icon: Pencil },
};

const FIELD_LABEL: Record<string, string> = {
    lead_status: 'Lead status',
    problem_statement: 'Problem statement',
    contact_status: 'Call / Visit status',
    next_followup_at: 'Follow-up',
    note: 'Note',
};

/** Everything that happened to a lead, newest first. */
export function Timeline({ activities }: { activities: CrmActivity[] }) {
    if (activities.length === 0) {
        return (
            <p className="text-sm text-slate-500">Nothing has happened yet.</p>
        );
    }

    return (
        <ol className="space-y-4">
            {activities.map((activity) => {
                const { label, icon: Icon } = META[activity.type];
                const changes = (activity.meta?.changes ?? []).filter(
                    (change) => change.field !== 'note',
                );

                return (
                    <li key={activity.id} className="flex gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600">
                            <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="text-sm font-bold text-slate-900">
                                    {label}
                                    {activity.contact_status
                                        ? `: ${activity.contact_status}`
                                        : ''}
                                </p>
                                {activity.call_duration ? (
                                    <Badge tone="info">
                                        {formatDuration(activity.call_duration)}
                                    </Badge>
                                ) : null}
                                {activity.is_first_call ? (
                                    <Badge tone="success">First call</Badge>
                                ) : null}
                                {activity.is_due_followup ? (
                                    <Badge tone="warning">Follow-up done</Badge>
                                ) : null}
                                {activity.type === 'sale' &&
                                activity.meta?.amount ? (
                                    <Badge tone="green">
                                        {activity.meta.amount}
                                    </Badge>
                                ) : null}
                            </div>
                            {changes.map((change) => (
                                <p
                                    key={change.field}
                                    className="flex flex-wrap items-center gap-1 text-xs text-slate-600"
                                >
                                    <span className="font-semibold">
                                        {FIELD_LABEL[change.field] ??
                                            change.field}
                                        :
                                    </span>
                                    <span>
                                        {change.field === 'next_followup_at'
                                            ? formatDateTime(change.old)
                                            : (change.old ?? '–')}
                                    </span>
                                    <ArrowRight className="size-3" />
                                    <span className="font-semibold text-slate-900">
                                        {change.field === 'next_followup_at' &&
                                        change.new
                                            ? formatDateTime(change.new)
                                            : (change.new ?? 'cleared')}
                                    </span>
                                </p>
                            ))}
                            {activity.type === 'assigned' ||
                            activity.type === 'secondary_owner' ? (
                                <p className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
                                    <span>
                                        {activity.meta?.from_name ?? '–'}
                                    </span>
                                    <ArrowRight className="size-3" />
                                    <span className="font-semibold text-slate-900">
                                        {activity.meta?.to_name ?? 'removed'}
                                    </span>
                                </p>
                            ) : null}
                            {activity.note ? (
                                <p className="text-sm break-words whitespace-pre-wrap text-slate-700">
                                    {activity.note}
                                </p>
                            ) : null}
                            <p className="text-[11px] text-slate-400">
                                {activity.user ?? 'System'} ·{' '}
                                {formatDateTime(activity.created_at)}
                            </p>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
