import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import { useSaveProjectCustomerMutation } from '@/api/endpoints/ongoingTasks';
import type { OngoingProjectRef, ProjectCustomer } from '@/api/ongoing-types';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Modal, ModalContent } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';

/** Adds (or edits) a customer of a SaaS project; the saved customer is handed back. */
export function CustomerModal({
    open,
    onOpenChange,
    projectId,
    projects,
    scope,
    customer = null,
    onSaved,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The project the customer belongs to; omit it and pass `projects` to choose one. */
    projectId?: number;
    projects?: OngoingProjectRef[];
    scope: 'manage' | 'mine';
    customer?: ProjectCustomer | null;
    onSaved: (customer: ProjectCustomer) => void;
}) {
    return (
        <Modal open={open} onOpenChange={onOpenChange}>
            {open ? (
                <ModalContent
                    title={customer ? 'Edit customer' : 'Add a customer'}
                    description="The person or company who uses this project."
                >
                    <CustomerForm
                        projectId={projectId}
                        projects={projects}
                        scope={scope}
                        customer={customer}
                        onSaved={(saved) => {
                            onSaved(saved);
                            onOpenChange(false);
                        }}
                    />
                </ModalContent>
            ) : null}
        </Modal>
    );
}

function CustomerForm({
    projectId,
    projects,
    scope,
    customer,
    onSaved,
}: {
    projectId?: number;
    projects?: OngoingProjectRef[];
    scope: 'manage' | 'mine';
    customer: ProjectCustomer | null;
    onSaved: (customer: ProjectCustomer) => void;
}) {
    const [save, { isLoading }] = useSaveProjectCustomerMutation();
    const [chosen, setChosen] = useState(projectId ? String(projectId) : '');
    const [name, setName] = useState(customer?.name ?? '');
    const [company, setCompany] = useState(customer?.company_name ?? '');
    const [email, setEmail] = useState(customer?.email ?? '');
    const [phone, setPhone] = useState(customer?.phone ?? '');
    const [note, setNote] = useState(customer?.note ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    return (
        <form
            className="space-y-4"
            onSubmit={async (event) => {
                // The modal sits inside the task drawer's form in the DOM tree of React.
                event.preventDefault();
                event.stopPropagation();

                try {
                    const saved = await save({
                        projectId: Number(chosen),
                        scope,
                        id: customer?.id,
                        name,
                        company_name: company || null,
                        email: email || null,
                        phone: phone || null,
                        note: note || null,
                    }).unwrap();
                    toast.success(
                        customer ? 'Customer updated.' : 'Customer added.',
                    );
                    onSaved(saved);
                } catch (error) {
                    const fields = fieldErrors(error);
                    setErrors(fields);

                    if (Object.keys(fields).length === 0) {
                        toast.error(errorMessage(error));
                    }
                }
            }}
        >
            {projects ? (
                <Field label="Project" required error={errors.project}>
                    <Select
                        value={chosen}
                        onValueChange={setChosen}
                        placeholder="Choose a project"
                        options={projects.map((project) => ({
                            value: String(project.id),
                            label: `${project.name} (${project.project_code})`,
                        }))}
                    />
                </Field>
            ) : null}
            <Field label="Name" required error={errors.name}>
                <Input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                />
            </Field>
            <Field label="Company" error={errors.company_name}>
                <Input
                    value={company}
                    onChange={(event) => setCompany(event.target.value)}
                />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" error={errors.email}>
                    <Input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                    />
                </Field>
                <Field label="Phone" error={errors.phone}>
                    <Input
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                    />
                </Field>
            </div>
            <Field label="Note" error={errors.note}>
                <Textarea
                    rows={2}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                />
            </Field>
            <Button type="submit" block loading={isLoading} disabled={!chosen}>
                {customer ? 'Save customer' : 'Add customer'}
            </Button>
        </form>
    );
}
