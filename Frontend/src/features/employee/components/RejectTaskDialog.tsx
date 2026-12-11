import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';

/** Asks why a general task is being turned down; the manager sees the reason. */
export function RejectTaskDialog({
    taskTitle,
    onClose,
    onSubmit,
    loading = false,
}: {
    taskTitle: string | null;
    onClose: () => void;
    onSubmit: (reason: string) => void;
    loading?: boolean;
}) {
    return (
        <Modal
            open={taskTitle !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            {taskTitle !== null ? (
                <RejectTaskForm
                    taskTitle={taskTitle}
                    onSubmit={onSubmit}
                    loading={loading}
                />
            ) : null}
        </Modal>
    );
}

function RejectTaskForm({
    taskTitle,
    onSubmit,
    loading,
}: {
    taskTitle: string;
    onSubmit: (reason: string) => void;
    loading: boolean;
}) {
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    const submit = () => {
        if (reason.trim().length < 3) {
            setError('Tell your manager why you are rejecting this task.');

            return;
        }

        setError('');
        onSubmit(reason.trim());
    };

    return (
        <ModalContent
            title="Reject task"
            description={taskTitle}
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button
                        variant="destructive"
                        loading={loading}
                        onClick={submit}
                    >
                        Reject task
                    </Button>
                </>
            }
        >
            <Field
                label="Reason"
                hint="Your manager sees this and can give the task to someone else."
            >
                <Textarea
                    rows={3}
                    maxLength={1000}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                />
            </Field>
            {error ? (
                <p
                    role="alert"
                    className="mt-2 text-xs font-medium text-red-600"
                >
                    {error}
                </p>
            ) : null}
        </ModalContent>
    );
}
