import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useSaveMyOngoingTaskMutation,
    useSaveOngoingTaskMutation,
} from '@/api/endpoints/ongoingTasks';
import type { Person } from '@/api/general-types';
import type { OngoingTask } from '@/api/ongoing-types';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select } from '@/components/ui/select';

import { CustomerModal } from './CustomerModal';
import { CustomerSelect } from './CustomerSelect';

const PRIORITIES = ['urgent', 'high', 'normal', 'low'].map((value) => ({
    value,
    label: value[0].toUpperCase() + value.slice(1),
}));

/** The add / edit form of an ongoing task, shared by managers and by team members. */
export function TaskForm({
    projectId,
    task,
    people,
    onDone,
    scope = 'manage',
    defaultAssignee = '',
}: {
    projectId: number;
    task: OngoingTask | null;
    people: Person[];
    onDone: () => void;
    /** `manage`: a manager's endpoints; `mine`: an employee on the ongoing team. */
    scope?: 'manage' | 'mine';
    defaultAssignee?: string;
}) {
    const [saveAsManager, { isLoading: managing }] =
        useSaveOngoingTaskMutation();
    const [saveAsMember, { isLoading: working }] =
        useSaveMyOngoingTaskMutation();
    const save = scope === 'mine' ? saveAsMember : saveAsManager;
    const isLoading = scope === 'mine' ? working : managing;
    const [title, setTitle] = useState(task?.title ?? '');
    const [description, setDescription] = useState(task?.description ?? '');
    const [assignees, setAssignees] = useState<string[]>(() => {
        const first = task?.assignee?.id ?? defaultAssignee;

        return first ? [String(first)] : [];
    });
    const [priority, setPriority] = useState<string>(
        task?.priority ?? 'normal',
    );
    const [deadline, setDeadline] = useState(task?.deadline ?? '');
    const [customer, setCustomer] = useState<{
        id: number;
        name: string;
    } | null>(task?.customer ?? null);
    const [addingCustomer, setAddingCustomer] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const assigneeOptions = people.map((person) => ({
        value: String(person.id),
        label: `${person.name} (${person.developer_code})`,
    }));

    return (
        <>
            <form
                className="flex min-h-0 flex-1 flex-col"
                onSubmit={async (event) => {
                    event.preventDefault();

                    try {
                        // A new task is made once per chosen employee; an edit keeps its one assignee.
                        for (const assignee of task
                            ? assignees.slice(0, 1)
                            : assignees.length > 0
                              ? assignees
                              : ['']) {
                            await save({
                                projectId,
                                id: task?.id,
                                title,
                                description: description || null,
                                assigned_developer_id: Number(assignee),
                                customer_id: customer?.id ?? null,
                                priority,
                                deadline,
                            }).unwrap();
                        }

                        toast.success(
                            task
                                ? 'Task updated.'
                                : assignees.length > 1
                                  ? `${assignees.length} tasks added.`
                                  : 'Task added.',
                        );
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
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                    <Field label="Title" required error={errors.title}>
                        <Input
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                        />
                    </Field>
                    <Field label="Description" error={errors.description}>
                        <Textarea
                            rows={3}
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Assign to"
                        required
                        error={errors.assigned_developer_id}
                    >
                        {task ? (
                            <Select
                                value={assignees[0] ?? ''}
                                onValueChange={(value) => setAssignees([value])}
                                placeholder="Choose a team member"
                                options={assigneeOptions}
                            />
                        ) : (
                            <MultiSelect
                                value={assignees}
                                onValueChange={setAssignees}
                                placeholder="Choose team members"
                                options={assigneeOptions}
                            />
                        )}
                    </Field>
                    <Field label="Customer" error={errors.customer_id}>
                        <CustomerSelect
                            projectId={projectId}
                            scope={scope === 'mine' ? 'mine' : 'manage'}
                            value={customer?.id ?? null}
                            selected={customer}
                            onChange={setCustomer}
                            onAdd={() => setAddingCustomer(true)}
                        />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Priority" error={errors.priority}>
                            <Select
                                value={priority}
                                onValueChange={setPriority}
                                options={PRIORITIES}
                            />
                        </Field>
                        <Field
                            label="Deadline"
                            required
                            error={errors.deadline}
                        >
                            <Input
                                type="date"
                                value={deadline}
                                onChange={(event) =>
                                    setDeadline(event.target.value)
                                }
                            />
                        </Field>
                    </div>
                </div>
                <div className="border-t border-slate-100 p-4">
                    <Button type="submit" block loading={isLoading}>
                        {task ? 'Save task' : 'Add task'}
                    </Button>
                </div>
            </form>
            <CustomerModal
                open={addingCustomer}
                onOpenChange={setAddingCustomer}
                projectId={projectId}
                scope={scope === 'mine' ? 'mine' : 'manage'}
                onSaved={(saved) =>
                    setCustomer({ id: saved.id, name: saved.name })
                }
            />
        </>
    );
}
