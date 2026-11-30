import { Bot, KeyRound, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import type { ChatBot, ChatBotCredentials } from '@/api/chat-types';
import {
    useCreateChatBotMutation,
    useDeleteChatBotMutation,
    useGetChatBotsQuery,
    useRegenerateChatBotTokenMutation,
} from '@/api/endpoints/chat';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useRun } from '@/hooks/useRun';

import { BotCredentialsDialog } from './BotCredentialsDialog';

/** A group admin's bots: make one, get its token and script, re-key it or remove it. */
export function BotsSection({ conversationId }: { conversationId: number }) {
    const run = useRun();
    const { data } = useGetChatBotsQuery(conversationId);
    const [create, { isLoading: creating }] = useCreateChatBotMutation();
    const [regenerate] = useRegenerateChatBotTokenMutation();
    const [remove, { isLoading: removing }] = useDeleteChatBotMutation();
    const [name, setName] = useState('');
    const [nameError, setNameError] = useState<string | undefined>();
    const [credentials, setCredentials] = useState<ChatBotCredentials | null>(
        null,
    );
    const [rekey, setRekey] = useState<ChatBot | null>(null);
    const [removeTarget, setRemoveTarget] = useState<ChatBot | null>(null);
    const bots = data?.bots ?? [];

    const submit = async () => {
        try {
            setCredentials(
                await create({
                    id: conversationId,
                    name: name.trim(),
                }).unwrap(),
            );
            setName('');
        } catch (failure) {
            const fields = fieldErrors(failure);

            if (fields.name) {
                setNameError(fields.name);
            } else {
                toast.error(errorMessage(failure));
            }
        }
    };

    return (
        <div className="space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Bot className="size-4" /> Bots ({bots.length})
            </h2>
            <p className="text-xs text-slate-500">
                A bot posts into this group from a script, for example a daily
                report from Google Apps Script.
            </p>

            {bots.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                    {bots.map((bot) => (
                        <li
                            key={bot.id}
                            className="flex min-h-14 items-center gap-2 py-2"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-slate-900">
                                    {bot.name}
                                </p>
                                <p className="truncate text-[11px] text-slate-500">
                                    {bot.last_used_at
                                        ? `Last used ${new Date(bot.last_used_at).toLocaleString()}`
                                        : 'Never used yet'}
                                </p>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`New token for ${bot.name}`}
                                onClick={() => setRekey(bot)}
                            >
                                <KeyRound className="size-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${bot.name}`}
                                onClick={() => setRemoveTarget(bot)}
                            >
                                <Trash2 className="size-4 text-red-600" />
                            </Button>
                        </li>
                    ))}
                </ul>
            ) : null}

            <form
                className="space-y-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                <Field label="New bot name" error={nameError}>
                    <Input
                        value={name}
                        maxLength={60}
                        placeholder="Attendance Bot"
                        onChange={(event) => {
                            setName(event.target.value);
                            setNameError(undefined);
                        }}
                    />
                </Field>
                <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    loading={creating}
                    disabled={name.trim().length < 2}
                >
                    <Bot className="size-4" /> Create bot
                </Button>
            </form>

            <BotCredentialsDialog
                credentials={credentials}
                onClose={() => setCredentials(null)}
            />

            <ConfirmDialog
                open={rekey !== null}
                onOpenChange={(open) => !open && setRekey(null)}
                title="Make a new token?"
                description="The old token stops working right away, so update any script that uses it."
                confirmLabel="Make new token"
                onConfirm={async () => {
                    if (!rekey) {
                        return;
                    }

                    try {
                        setCredentials(
                            await regenerate({
                                id: conversationId,
                                bot_id: rekey.id,
                            }).unwrap(),
                        );
                        setRekey(null);
                    } catch (failure) {
                        toast.error(errorMessage(failure));
                    }
                }}
            />

            <ConfirmDialog
                open={removeTarget !== null}
                onOpenChange={(open) => !open && setRemoveTarget(null)}
                destructive
                title={`Delete ${removeTarget?.name ?? 'this bot'}?`}
                description="It leaves the group and its token stops working. Its past messages stay."
                confirmLabel="Delete"
                loading={removing}
                onConfirm={async () => {
                    if (
                        removeTarget &&
                        (await run(
                            remove({
                                id: conversationId,
                                bot_id: removeTarget.id,
                            }),
                            'Bot deleted.',
                        ))
                    ) {
                        setRemoveTarget(null);
                    }
                }}
            />
        </div>
    );
}
