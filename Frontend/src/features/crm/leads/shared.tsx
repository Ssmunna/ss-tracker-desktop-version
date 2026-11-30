import { MessageCircle } from 'lucide-react';

import type { CrmLead } from '@/api/crm-types';
import { formatDateTime } from '@/lib/date';

import { formatDuration, whatsappLink } from './format';

/** A status pill painted with the colour set in CRM Settings. */
export function StatusPill({ name, color }: { name: string; color: string }) {
    return (
        <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
            style={{
                backgroundColor: `color-mix(in oklab, ${color} 14%, white)`,
                color,
            }}
        >
            <span
                aria-hidden
                className="size-1.5 rounded-full"
                style={{ backgroundColor: color }}
            />
            {name}
        </span>
    );
}

export function PhoneLinks({ lead }: { lead: CrmLead }) {
    return (
        <span className="inline-flex items-center gap-1.5">
            <a
                href={`tel:${lead.phone}`}
                onClick={(event) => event.stopPropagation()}
                className="font-semibold text-slate-900 hover:underline"
            >
                {lead.phone}
            </a>
            {lead.whatsapp_number ? (
                <a
                    href={whatsappLink(lead.whatsapp_number)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`WhatsApp ${lead.whatsapp_number}`}
                    onClick={(event) => event.stopPropagation()}
                    className="text-emerald-600"
                >
                    <MessageCircle className="size-4" />
                </a>
            ) : null}
        </span>
    );
}

export function FollowupText({ lead }: { lead: CrmLead }) {
    if (!lead.next_followup_at) {
        return <span className="text-slate-400">–</span>;
    }

    return (
        <span
            className={
                lead.is_overdue ? 'font-bold text-red-600' : 'text-slate-700'
            }
        >
            {formatDateTime(lead.next_followup_at)}
            {lead.is_overdue ? ' · overdue' : ''}
        </span>
    );
}

export function ContactText({ lead }: { lead: CrmLead }) {
    if (!lead.contact_status) {
        return <span className="text-slate-400">–</span>;
    }

    return (
        <span>
            {lead.contact_status.name}
            {lead.last_call_duration
                ? ` · ${formatDuration(lead.last_call_duration)}`
                : ''}
        </span>
    );
}
