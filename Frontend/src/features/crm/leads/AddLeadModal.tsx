import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useAddCrmLeadMutation,
    useGetCrmBootstrapQuery,
    useLazyCheckCrmPhoneQuery,
} from '@/api/endpoints/crm';
import type { CrmNewLeadInput } from '@/api/crm-types';
import { useAppSelector } from '@/app/hooks';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { ModalClose, ModalContent } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { selectMe } from '@/features/auth/authSlice';
import { usePermissions } from '@/hooks/usePermissions';

import { toApiDateTime } from './format';

type Form = Record<string, string>;

const TEXT_FIELDS = [
    'whatsapp_number',
    'telegram_number',
    'email',
    'owner_name',
    'manager_name',
    'manager_number',
    'birthday',
    'note',
] as const;

/** Add one lead by hand. The agent who will own it is picked here. */
export function AddLeadForm({ onDone }: { onDone: (id: number) => void }) {
    const me = useAppSelector(selectMe)!;
    const { can } = usePermissions();
    const { data: lists } = useGetCrmBootstrapQuery();
    const [add, { isLoading }] = useAddCrmLeadMutation();
    const [checkPhone, phoneCheck] = useLazyCheckCrmPhoneQuery();
    const canPickAgent = can('crm.leads.assign');
    const iAmAgent = lists?.agents.some((agent) => agent.id === me.user.id);
    const [form, setForm] = useState<Form>({
        agent: iAmAgent ? String(me.user.id) : '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [more, setMore] = useState(false);
    const MORE_FIELDS = [
        'whatsapp_number',
        'telegram_number',
        'email',
        'manager_name',
        'manager_number',
        'birthday',
        'lead_source_id',
    ];
    // A server error on a hidden field has to be visible.
    const showMore = more || MORE_FIELDS.some((key) => errors[key]);
    const set = (key: string, value: string) =>
        setForm((current) => ({ ...current, [key]: value }));
    const text = (key: string, label: string, props?: { type?: string }) => (
        <Field label={label} error={errors[key]}>
            <Input
                type={props?.type}
                value={form[key] ?? ''}
                onChange={(event) => set(key, event.target.value)}
            />
        </Field>
    );
    const options = (rows: Array<{ id: number; name: string }> | undefined) =>
        (rows ?? []).map((row) => ({ value: String(row.id), label: row.name }));
    const duplicate = phoneCheck.data?.exists ? phoneCheck.data : null;

    return (
        <ModalContent
            size="lg"
            title="Add lead"
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        type="submit"
                        form="crm-add-lead"
                        loading={isLoading}
                    >
                        Add lead
                    </Button>
                </>
            }
        >
            <form
                id="crm-add-lead"
                className="grid gap-4 pt-1 sm:grid-cols-2"
                onSubmit={async (event) => {
                    event.preventDefault();

                    const body: Record<string, unknown> = {
                        phone: form.phone ?? '',
                        business_name: form.business_name ?? '',
                    };

                    for (const key of TEXT_FIELDS) {
                        if (form[key]) {
                            body[key] = form[key];
                        }
                    }

                    for (const [key, field] of [
                        ['lead_source_id', 'source'],
                        ['industry_id', 'industry'],
                        ['location_id', 'location'],
                        ['problem_statement_id', 'problem'],
                        ['lead_status_id', 'status'],
                        ['assigned_to', 'agent'],
                    ] as const) {
                        if (form[field]) {
                            body[key] = Number(form[field]);
                        }
                    }

                    if (form.followup) {
                        body.next_followup_at = toApiDateTime(form.followup);
                    }

                    try {
                        const result = await add(
                            body as unknown as CrmNewLeadInput,
                        ).unwrap();
                        toast.success(result.message);
                        onDone(result.lead.id);
                    } catch (error) {
                        const fields = fieldErrors(error);
                        setErrors(fields);

                        if (Object.keys(fields).length === 0) {
                            toast.error(errorMessage(error));
                        }
                    }
                }}
            >
                <Field
                    label="Phone number"
                    required
                    error={
                        errors.phone ??
                        (duplicate
                            ? `Already a lead${duplicate.business_name ? ` (${duplicate.business_name})` : ''}, owned by ${duplicate.owner}.`
                            : undefined)
                    }
                >
                    <Input
                        inputMode="tel"
                        value={form.phone ?? ''}
                        onChange={(event) => set('phone', event.target.value)}
                        onBlur={() => form.phone && void checkPhone(form.phone)}
                    />
                </Field>
                <Field
                    label="Business name"
                    required
                    error={errors.business_name}
                >
                    <Input
                        value={form.business_name ?? ''}
                        onChange={(event) =>
                            set('business_name', event.target.value)
                        }
                    />
                </Field>
                {text('owner_name', 'Owner name')}
                <Field label="Location" error={errors.location_id}>
                    <Select
                        value={form.location}
                        onValueChange={(value) => set('location', value)}
                        placeholder="Select"
                        options={options(lists?.locations)}
                    />
                </Field>

                <Field label="Industry" error={errors.industry_id}>
                    <Select
                        value={form.industry}
                        onValueChange={(value) => set('industry', value)}
                        placeholder="No Industry"
                        options={options(lists?.industries)}
                    />
                </Field>
                <Field
                    label="Problem statement"
                    error={errors.problem_statement_id}
                >
                    <Select
                        value={form.problem}
                        onValueChange={(value) => set('problem', value)}
                        placeholder="Select"
                        options={options(lists?.problem_statements)}
                    />
                </Field>
                <Field label="Lead status" error={errors.lead_status_id}>
                    <Select
                        value={form.status}
                        onValueChange={(value) => set('status', value)}
                        placeholder="Default status"
                        options={options(
                            lists?.lead_statuses.filter(
                                (status) => !status.is_won,
                            ),
                        )}
                    />
                </Field>
                <Field label="Follow-up date" error={errors.next_followup_at}>
                    <Input
                        type="datetime-local"
                        value={form.followup ?? ''}
                        onChange={(event) =>
                            set('followup', event.target.value)
                        }
                    />
                </Field>
                <Field
                    label="Agent"
                    required
                    error={errors.assigned_to}
                    hint={
                        canPickAgent
                            ? 'This agent will own and work the lead.'
                            : 'Leads you add are yours.'
                    }
                >
                    <Select
                        value={form.agent}
                        onValueChange={(value) => set('agent', value)}
                        disabled={!canPickAgent}
                        placeholder="Select an agent"
                        options={options(lists?.agents)}
                    />
                </Field>
                <div className="sm:col-span-2">
                    <button
                        type="button"
                        aria-expanded={showMore}
                        className="text-sm font-bold text-brand-600 hover:underline"
                        onClick={() => setMore((current) => !current)}
                    >
                        {showMore
                            ? 'Hide extra details'
                            : 'More details (WhatsApp, email, manager, lead source...)'}
                    </button>
                </div>
                {showMore ? (
                    <>
                        {text('whatsapp_number', 'WhatsApp number')}
                        {text('telegram_number', 'Telegram number')}
                        {text('email', 'Email', { type: 'email' })}
                        {text('manager_name', 'Manager name')}
                        {text('manager_number', 'Manager number')}
                        {text('birthday', 'Birth day', { type: 'date' })}
                        <Field
                            label="Lead source"
                            error={errors.lead_source_id}
                        >
                            <Select
                                value={form.source}
                                onValueChange={(value) => set('source', value)}
                                placeholder="No Source"
                                options={options(lists?.lead_sources)}
                            />
                        </Field>
                    </>
                ) : null}
                <div className="sm:col-span-2">
                    <Field label="Notes" error={errors.note}>
                        <Textarea
                            rows={3}
                            value={form.note ?? ''}
                            onChange={(event) =>
                                set('note', event.target.value)
                            }
                        />
                    </Field>
                </div>
            </form>
        </ModalContent>
    );
}
