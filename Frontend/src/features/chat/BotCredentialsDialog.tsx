import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import type { ChatBotCredentials } from '@/api/chat-types';
import { Button } from '@/components/ui/button';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';

import { botApiUrl, isLocalAddress } from './botApiUrl';
import { buildBotScript } from './botScript';

function CopyButton({
    value,
    label,
    variant = 'outline',
}: {
    value: string;
    label: string;
    variant?: 'outline' | 'primary';
}) {
    const [copied, setCopied] = useState(false);

    return (
        <Button
            type="button"
            size="sm"
            variant={variant}
            aria-label={`Copy ${label}`}
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(value);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                } catch {
                    toast.error('Could not copy. Select the text and copy it.');
                }
            }}
        >
            {copied ? (
                <Check className="size-4" />
            ) : (
                <Copy className="size-4" />
            )}
            {copied ? 'Copied' : 'Copy'}
        </Button>
    );
}

function Credential({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-1">
            <p className="text-[11px] font-bold text-slate-500">{label}</p>
            <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded bg-slate-100 px-2 py-1.5 text-xs text-slate-800 select-all">
                    {value}
                </code>
                <CopyButton value={value} label={label} />
            </div>
        </div>
    );
}

/**
 * Shows a new bot's credentials and a ready-made Apps Script. The token is displayed only here:
 * the server keeps just a hash, so closing this dialog is the last chance to copy it.
 */
export function BotCredentialsDialog({
    credentials,
    onClose,
}: {
    credentials: ChatBotCredentials | null;
    onClose: () => void;
}) {
    const apiUrl = credentials ? botApiUrl() : '';
    const script = credentials
        ? buildBotScript({
              botName: credentials.bot.name,
              apiUrl,
              token: credentials.token,
              chatId: credentials.chat_id,
          })
        : '';

    return (
        <Modal
            open={credentials !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            {credentials ? (
                <ModalContent
                    size="lg"
                    title={`${credentials.bot.name} is ready`}
                    description="Copy the token now. It is shown only once; if you lose it, make a new one."
                    footer={
                        <ModalClose asChild>
                            <Button>Done</Button>
                        </ModalClose>
                    }
                >
                    <div className="space-y-4">
                        {isLocalAddress(apiUrl) ? (
                            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                                This address only works on this computer. Create
                                the bot from the live site so Google can reach
                                it.
                            </p>
                        ) : null}
                        <Credential
                            label="Group ID"
                            value={String(credentials.chat_id)}
                        />
                        <Credential
                            label="Bot token (keep it secret)"
                            value={credentials.token}
                        />
                        <Credential label="API URL" value={apiUrl} />

                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-bold text-slate-500">
                                    Google Apps Script, ready to paste
                                </p>
                                <CopyButton
                                    value={script}
                                    label="script"
                                    variant="primary"
                                />
                            </div>
                            <textarea
                                readOnly
                                aria-label="Google Apps Script"
                                value={script}
                                rows={9}
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800"
                            />
                            <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-600">
                                <li>
                                    Open script.google.com and start a new
                                    project.
                                </li>
                                <li>Paste the script and save.</li>
                                <li>
                                    Run <b>testMessage</b>, allow the
                                    permissions, and check the group.
                                </li>
                            </ol>
                        </div>
                    </div>
                </ModalContent>
            ) : null}
        </Modal>
    );
}
