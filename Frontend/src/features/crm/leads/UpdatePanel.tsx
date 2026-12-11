import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useGetCrmBootstrapQuery,
    useUpdateCrmLeadMutation,
} from '@/api/endpoints/crm';
import type { CrmLead, CrmLeadUpdateInput } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

import { parseDuration, toApiDateTime, toLocalInput } from './format';

type Contact = 'none' | 'call' | 'visit';

interface ProductRow {
    product: string;
    quantity: string;
}

/**
 * The lead update button. It changes only: Problem Statement, Lead Status, Call/Visit Status,
 * Follow-up date, Notes, Call Duration, Sales Value and the owner / manager contact. The rest of the lead's info cannot be edited.
 */
export function UpdatePanel({
    lead,
    onSaved,
}: {
    lead: CrmLead;
    onSaved?: () => void;
}) {
    const { data: lists } = useGetCrmBootstrapQuery();
    const [update, { isLoading }] = useUpdateCrmLeadMutation();
    const initial = {
        statusId: String(lead.lead_status?.id ?? ''),
        problemId: lead.problem_statement
            ? String(lead.problem_statement.id)
            : '',
        followup: toLocalInput(lead.next_followup_at),
        ownerName: lead.owner_name ?? '',
        managerName: lead.manager_name ?? '',
        managerNumber: lead.manager_number ?? '',
    };
    const [contact, setContact] = useState<Contact>('none');
    const [contactStatus, setContactStatus] = useState('');
    const [duration, setDuration] = useState('');
    const [statusId, setStatusId] = useState(initial.statusId);
    const [problemId, setProblemId] = useState(initial.problemId);
    const [followup, setFollowup] = useState(initial.followup);
    const [ownerName, setOwnerName] = useState(initial.ownerName);
    const [managerName, setManagerName] = useState(initial.managerName);
    const [managerNumber, setManagerNumber] = useState(initial.managerNumber);
    const [note, setNote] = useState('');
    const [salesValue, setSalesValue] = useState('');
    const [products, setProducts] = useState<ProductRow[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const status = lists?.lead_statuses.find((s) => String(s.id) === statusId);
    const picked = lists?.contact_statuses.find(
        (s) => String(s.id) === contactStatus,
    );
    const closesSale = !!status?.is_won && statusId !== initial.statusId;
    const contactOptions = (lists?.contact_statuses ?? [])
        .filter(
            (s) =>
                contact !== 'none' &&
                (s.applies_to === 'both' || s.applies_to === contact),
        )
        .map((s) => ({ value: String(s.id), label: s.name }));
    const saleStatus = lists?.lead_statuses.find((s) => s.is_won);

    const pickContactStatus = (value: string) => {
        setContactStatus(value);
        const next = lists?.contact_statuses.find(
            (s) => String(s.id) === value,
        );

        // A "Won" result only makes sense together with the sale status.
        if (next?.is_won && saleStatus) {
            setStatusId(String(saleStatus.id));
        }
    };

    const reset = () => {
        setContact('none');
        setContactStatus('');
        setDuration('');
        setStatusId(initial.statusId);
        setProblemId(initial.problemId);
        setFollowup(initial.followup);
        setOwnerName(initial.ownerName);
        setManagerName(initial.managerName);
        setManagerNumber(initial.managerNumber);
        setNote('');
        setSalesValue('');
        setProducts([]);
        setErrors({});
    };

    const submit = async () => {
        const body: CrmLeadUpdateInput = {};
        const problems: Record<string, string> = {};

        if (contact !== 'none') {
            if (!contactStatus) {
                problems.contact_status_id = 'Choose the result.';
            } else {
                body.contact_type = contact;
                body.contact_status_id = Number(contactStatus);
            }

            if (contact === 'call' && duration.trim() !== '') {
                const seconds = parseDuration(duration);

                if (seconds === null || seconds < 1) {
                    problems.call_duration = 'Use minutes:seconds, like 3:05.';
                } else {
                    body.call_duration = seconds;
                }
            }
        }

        if (statusId !== initial.statusId) {
            body.lead_status_id = Number(statusId);
        }

        if (problemId !== initial.problemId) {
            body.problem_statement_id = problemId ? Number(problemId) : null;
        }

        if (followup !== initial.followup) {
            body.next_followup_at = followup ? toApiDateTime(followup) : null;
        }

        if (ownerName.trim() !== initial.ownerName) {
            body.owner_name = ownerName.trim() || null;
        }

        if (managerName.trim() !== initial.managerName) {
            body.manager_name = managerName.trim() || null;
        }

        if (managerNumber.trim() !== initial.managerNumber) {
            body.manager_number = managerNumber.trim() || null;
        }

        if (note.trim()) {
            body.note = note.trim();
        }

        if (closesSale) {
            body.sales_value = Number(salesValue);
            body.items = products
                .filter((row) => row.product)
                .map((row) => ({
                    product_id: Number(row.product),
                    quantity: Number(row.quantity) || 1,
                }));
        }

        if (Object.keys(problems).length > 0) {
            setErrors(problems);

            return;
        }

        if (Object.keys(body).length === 0) {
            toast.error('Change at least one field first.');

            return;
        }

        try {
            const result = await update({ id: lead.id, ...body }).unwrap();
            toast.success(result.message);
            reset();
            onSaved?.();
        } catch (error) {
            const fields = fieldErrors(error);
            setErrors(fields);

            if (Object.keys(fields).length === 0) {
                toast.error(errorMessage(error));
            }
        }
    };

    return (
        <Card className="space-y-4">
            <div>
                <h2 className="text-base font-bold text-slate-900">
                    Update lead
                </h2>
                <p className="text-xs text-slate-500">
                    Log the call or visit and change what moved. Only these
                    fields can be changed.
                </p>
            </div>

            <div
                role="group"
                aria-label="Contact type"
                className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
            >
                {(
                    [
                        ['none', 'No contact'],
                        ['call', 'Call'],
                        ['visit', 'Visit'],
                    ] as const
                ).map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={contact === value}
                        onClick={() => {
                            setContact(value);
                            setContactStatus('');
                            setDuration('');
                        }}
                        className={cn(
                            'min-h-10 rounded-lg text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none',
                            contact === value
                                ? 'bg-white text-brand-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-900',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                {contact !== 'none' ? (
                    <Field
                        label={
                            contact === 'call' ? 'Call status' : 'Visit status'
                        }
                        required
                        error={errors.contact_status_id}
                    >
                        <Select
                            value={contactStatus || undefined}
                            onValueChange={pickContactStatus}
                            placeholder="Select the result"
                            options={contactOptions}
                        />
                    </Field>
                ) : null}
                {contact === 'call' ? (
                    <Field
                        label={
                            picked?.is_demo
                                ? 'Meeting duration'
                                : 'Call duration'
                        }
                        required={!!picked?.is_connected && !picked.is_demo}
                        hint="Minutes:seconds, like 3:05"
                        error={errors.call_duration}
                    >
                        <Input
                            inputMode="numeric"
                            placeholder="3:05"
                            value={duration}
                            onChange={(event) =>
                                setDuration(event.target.value)
                            }
                        />
                    </Field>
                ) : null}

                <Field label="Lead status" error={errors.lead_status_id}>
                    <Select
                        value={statusId}
                        onValueChange={setStatusId}
                        options={(lists?.lead_statuses ?? []).map((s) => ({
                            value: String(s.id),
                            label: s.name,
                        }))}
                    />
                </Field>
                <Field
                    label="Problem statement"
                    error={errors.problem_statement_id}
                >
                    <Select
                        value={problemId || undefined}
                        onValueChange={setProblemId}
                        placeholder="Not set"
                        options={(lists?.problem_statements ?? []).map((p) => ({
                            value: String(p.id),
                            label: p.name,
                        }))}
                    />
                </Field>
                <Field label="Follow-up date" error={errors.next_followup_at}>
                    <div className="flex gap-2">
                        <Input
                            type="datetime-local"
                            value={followup}
                            onChange={(event) =>
                                setFollowup(event.target.value)
                            }
                        />
                        {followup ? (
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Clear follow-up date"
                                onClick={() => setFollowup('')}
                            >
                                <X className="size-4" />
                            </Button>
                        ) : null}
                    </div>
                </Field>
            </div>

            {closesSale ? (
                <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-sm font-bold text-emerald-800">
                        Closing the sale
                    </p>
                    <Field
                        label="Sales value"
                        required
                        error={errors.sales_value}
                    >
                        <Input
                            inputMode="decimal"
                            value={salesValue}
                            onChange={(event) =>
                                setSalesValue(event.target.value)
                            }
                        />
                    </Field>
                    {products.map((row, index) => (
                        <div key={index} className="flex items-end gap-2">
                            <Field label="Product" className="flex-1">
                                <Select
                                    value={row.product || undefined}
                                    onValueChange={(value) =>
                                        setProducts((all) =>
                                            all.map((r, i) =>
                                                i === index
                                                    ? { ...r, product: value }
                                                    : r,
                                            ),
                                        )
                                    }
                                    placeholder="Select"
                                    options={(lists?.products ?? []).map(
                                        (p) => ({
                                            value: String(p.id),
                                            label: p.name,
                                        }),
                                    )}
                                />
                            </Field>
                            <Field label="Qty" className="w-20">
                                <Input
                                    inputMode="numeric"
                                    value={row.quantity}
                                    onChange={(event) =>
                                        setProducts((all) =>
                                            all.map((r, i) =>
                                                i === index
                                                    ? {
                                                          ...r,
                                                          quantity:
                                                              event.target
                                                                  .value,
                                                      }
                                                    : r,
                                            ),
                                        )
                                    }
                                />
                            </Field>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Remove product"
                                onClick={() =>
                                    setProducts((all) =>
                                        all.filter((_, i) => i !== index),
                                    )
                                }
                            >
                                <X className="size-4" />
                            </Button>
                        </div>
                    ))}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            setProducts((all) => [
                                ...all,
                                { product: '', quantity: '1' },
                            ])
                        }
                    >
                        <Plus className="size-4" /> Add product
                    </Button>
                </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Owner name" error={errors.owner_name}>
                    <Input
                        value={ownerName}
                        onChange={(event) => setOwnerName(event.target.value)}
                    />
                </Field>
                <Field label="Manager name" error={errors.manager_name}>
                    <Input
                        value={managerName}
                        onChange={(event) => setManagerName(event.target.value)}
                    />
                </Field>
                <Field label="Manager number" error={errors.manager_number}>
                    <Input
                        inputMode="tel"
                        value={managerNumber}
                        onChange={(event) =>
                            setManagerNumber(event.target.value)
                        }
                    />
                </Field>
            </div>

            <Field label="Notes" error={errors.note}>
                <Textarea
                    rows={3}
                    value={note}
                    placeholder="What was said or decided"
                    onChange={(event) => setNote(event.target.value)}
                />
            </Field>

            <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={reset}>
                    Reset
                </Button>
                <Button loading={isLoading} onClick={() => void submit()}>
                    Save update
                </Button>
            </div>
        </Card>
    );
}
