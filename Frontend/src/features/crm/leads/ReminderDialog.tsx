import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import { useAddCrmReminderMutation } from '@/api/endpoints/crm';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { ModalClose, ModalContent } from '@/components/ui/modal';

import { toApiDateTime } from './format';

const pad = (value: number) => String(value).padStart(2, '0');
const local = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

function quickOptions() {
    const hour = new Date(Date.now() + 60 * 60 * 1000);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);

    return [
        { label: 'In 1 hour', value: local(hour) },
        { label: 'Tomorrow 10:00', value: local(tomorrow) },
    ];
}

/** Set a private reminder on a lead: it pops up in the CRM at that time. */
export function ReminderForm({
    leadId,
    businessName,
    onDone,
}: {
    leadId: number;
    businessName: string;
    onDone: () => void;
}) {
    const [add, { isLoading }] = useAddCrmReminderMutation();
    const [at, setAt] = useState('');
    const [note, setNote] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    return (
        <ModalContent
            title="Set a reminder"
            description={`You will be reminded about ${businessName} at the time you choose. Only you can see it.`}
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        loading={isLoading}
                        disabled={!at}
                        onClick={async () => {
                            try {
                                const result = await add({
                                    leadId,
                                    remind_at: toApiDateTime(at),
                                    note: note.trim() || undefined,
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
                        Set reminder
                    </Button>
                </>
            }
        >
            <div className="space-y-4 pt-1">
                <Field label="Remind me at" required error={errors.remind_at}>
                    <Input
                        type="datetime-local"
                        value={at}
                        onChange={(event) => setAt(event.target.value)}
                    />
                </Field>
                <div className="flex flex-wrap gap-2">
                    {quickOptions().map((option) => (
                        <Button
                            key={option.label}
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setAt(option.value)}
                        >
                            {option.label}
                        </Button>
                    ))}
                </div>
                <Field label="Note" error={errors.note}>
                    <Textarea
                        rows={3}
                        value={note}
                        placeholder="Call after lunch, he asked"
                        onChange={(event) => setNote(event.target.value)}
                    />
                </Field>
            </div>
        </ModalContent>
    );
}
