import { BellRing } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import {
    useDoneCrmReminderMutation,
    useGetCrmRemindersQuery,
    useSnoozeCrmReminderMutation,
} from '@/api/endpoints/crm';
import type { AppNotificationEvent } from '@/api/chat-types';
import { Button } from '@/components/ui/button';
import { Modal, ModalContent } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { useEcho } from '@/features/chat/echoState';
import { useRun } from '@/hooks/useRun';
import { formatDateTime } from '@/lib/date';

/** Safety net for a reminder whose socket message was missed, and for ones that fired while offline. */
const POLL_MS = 60_000;

/**
 * The reminder pop-up: when a reminder you set comes due, a dialog lists it with Open lead,
 * Snooze and Done. Reminders that fired while you were away are waiting here when you open the app.
 * Renders nothing while there is nothing due.
 */
export function CrmReminderHost({ userId }: { userId: number }) {
    const navigate = useNavigate();
    const run = useRun();
    const echo = useEcho();
    const { data, refetch } = useGetCrmRemindersQuery(
        { status: 'due' },
        { pollingInterval: POLL_MS },
    );
    const [snooze] = useSnoozeCrmReminderMutation();
    const [done] = useDoneCrmReminderMutation();
    // "Later" hides a reminder for this session only; it comes back with the next page load.
    const [hidden, setHidden] = useState<number[]>([]);
    const due = (data?.items ?? []).filter((item) => !hidden.includes(item.id));

    useEffect(() => {
        if (!echo) {
            return;
        }

        const channel = echo.private(`chat.user.${userId}`);
        const onNotification = (event: AppNotificationEvent) => {
            if (event.type === 'crm_reminder') {
                void refetch();
            }
        };

        channel.listen('.app.notification', onNotification);

        return () => {
            channel.stopListening('.app.notification', onNotification);
        };
    }, [echo, userId, refetch]);

    return (
        <Modal
            open={due.length > 0}
            onOpenChange={(open) => {
                if (!open) {
                    setHidden((current) => [
                        ...current,
                        ...due.map((item) => item.id),
                    ]);
                }
            }}
        >
            {due.length > 0 ? (
                <ModalContent
                    title={
                        due.length === 1
                            ? 'Reminder'
                            : `${due.length} reminders`
                    }
                    description="These reminders are due now."
                    footer={
                        <Button
                            variant="secondary"
                            onClick={() =>
                                setHidden((current) => [
                                    ...current,
                                    ...due.map((item) => item.id),
                                ])
                            }
                        >
                            Later
                        </Button>
                    }
                >
                    <ul className="space-y-3">
                        {due.map((reminder) => (
                            <li
                                key={reminder.id}
                                className="space-y-2 rounded-xl border border-brand-200 bg-brand-50 p-3"
                            >
                                <div className="flex items-start gap-2">
                                    <BellRing className="mt-0.5 size-4 shrink-0 text-brand-600" />
                                    <div className="min-w-0">
                                        <p className="font-bold text-slate-900">
                                            {reminder.lead.business_name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {reminder.lead.phone} ·{' '}
                                            {formatDateTime(reminder.remind_at)}
                                        </p>
                                        {reminder.note ? (
                                            <p className="mt-1 text-sm break-words text-slate-700">
                                                {reminder.note}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            setHidden((current) => [
                                                ...current,
                                                reminder.id,
                                            ]);
                                            navigate(
                                                `/crm/leads/${reminder.lead.id}`,
                                            );
                                        }}
                                    >
                                        Open lead
                                    </Button>
                                    <Select
                                        aria-label={`Snooze ${reminder.lead.business_name}`}
                                        className="w-32"
                                        placeholder="Snooze"
                                        options={[
                                            {
                                                value: '10',
                                                label: '10 minutes',
                                            },
                                            {
                                                value: '30',
                                                label: '30 minutes',
                                            },
                                            { value: '60', label: '1 hour' },
                                        ]}
                                        onValueChange={(value) =>
                                            void run(
                                                snooze({
                                                    id: reminder.id,
                                                    minutes: Number(value) as
                                                        10 | 30 | 60,
                                                }),
                                            )
                                        }
                                    />
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            void run(done(reminder.id))
                                        }
                                    >
                                        Done
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </ModalContent>
            ) : null}
        </Modal>
    );
}
