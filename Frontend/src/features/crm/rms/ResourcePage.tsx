import {
    ArrowLeft,
    Copy,
    Download,
    ExternalLink,
    Eye,
    Pencil,
    Pin,
    PinOff,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import {
    useDeleteCrmResourceMutation,
    useGetCrmResourceQuery,
    useGetCrmResourceViewersQuery,
    usePinCrmResourceMutation,
} from '@/api/endpoints/crm';
import type { CrmResource } from '@/api/crm-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ErrorState } from '@/components/ui/empty-state';
import { Modal, ModalContent } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/hooks/usePermissions';
import { useRun } from '@/hooks/useRun';
import { formatDateTime } from '@/lib/date';
import { downloadFile, fetchBlobUrl } from '@/lib/download';

import { ResourceForm } from './ResourceForm';
import { fileSize, TYPE_META } from './meta';

/** One resource: the video, document or file shown inside the CRM, with Open for anything that cannot be. */
export function CrmResourcePage() {
    const id = Number(useParams().resourceId);
    const navigate = useNavigate();
    const run = useRun();
    const { can } = usePermissions();
    const { data, isLoading, isError, refetch } = useGetCrmResourceQuery(id);
    const [pin] = usePinCrmResourceMutation();
    const [remove] = useDeleteCrmResourceMutation();
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [viewers, setViewers] = useState(false);
    const resource = data?.resource;
    const manage = can('crm.rms.manage');

    if (isLoading) {
        return <Skeleton className="h-96 w-full" />;
    }

    if (isError || !resource) {
        return (
            <ErrorState
                title="Could not open this resource"
                description="It may have been removed, or it is not shared with your role."
                action={
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => refetch()}
                    >
                        Try again
                    </Button>
                }
            />
        );
    }

    const { label } = TYPE_META[resource.type];

    return (
        <div className="space-y-4">
            <Link
                to="/crm/rms"
                className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900"
            >
                <ArrowLeft className="size-4" /> Resources
            </Link>

            <Card className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-extrabold break-words text-slate-900">
                            {resource.title}
                        </h1>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <Badge tone="brand">{label}</Badge>
                            {resource.category ? (
                                <span>{resource.category.name}</span>
                            ) : null}
                            <span>
                                {resource.created_by} ·{' '}
                                {formatDateTime(resource.created_at)}
                            </span>
                            {resource.audience === 'roles' ? (
                                <span>
                                    For:{' '}
                                    {resource.roles
                                        .map((role) => role.name)
                                        .join(', ')}
                                </span>
                            ) : null}
                        </div>
                    </div>
                    {manage ? (
                        <div className="flex flex-wrap gap-1">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditing(true)}
                            >
                                <Pencil className="size-4" /> Edit
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    void run(
                                        pin({
                                            id: resource.id,
                                            is_pinned: !resource.is_pinned,
                                        }),
                                    )
                                }
                            >
                                {resource.is_pinned ? (
                                    <PinOff className="size-4" />
                                ) : (
                                    <Pin className="size-4" />
                                )}
                                {resource.is_pinned ? 'Unpin' : 'Pin'}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setViewers(true)}
                            >
                                <Eye className="size-4" /> Viewers
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Delete resource"
                                onClick={() => setDeleting(true)}
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        </div>
                    ) : null}
                </div>
                {resource.description ? (
                    <p className="text-sm break-words whitespace-pre-wrap text-slate-600">
                        {resource.description}
                    </p>
                ) : null}
            </Card>

            <Viewer resource={resource} />

            <Modal open={editing} onOpenChange={setEditing}>
                {editing ? (
                    <ResourceForm
                        resource={resource}
                        onDone={() => setEditing(false)}
                    />
                ) : null}
            </Modal>
            <Modal open={viewers} onOpenChange={setViewers}>
                {viewers ? <ViewersList id={resource.id} /> : null}
            </Modal>
            <ConfirmDialog
                open={deleting}
                onOpenChange={setDeleting}
                destructive
                title="Delete this resource?"
                description={`"${resource.title}" will no longer be visible to anyone.`}
                confirmLabel="Delete"
                onConfirm={async () => {
                    if (await run(remove(resource.id))) {
                        navigate('/crm/rms', { replace: true });
                    }
                }}
            />
        </div>
    );
}

function Viewer({ resource }: { resource: CrmResource }) {
    const [blobUrl, setBlobUrl] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (resource.type !== 'file' || !resource.previewable) {
            return;
        }

        let url: string | null = null;
        let cancelled = false;

        fetchBlobUrl(`/crm/resources/${resource.id}/file`)
            .then((next) => {
                if (cancelled) {
                    URL.revokeObjectURL(next);
                } else {
                    url = next;
                    setBlobUrl(next);
                }
            })
            .catch(() => setFailed(true));

        return () => {
            cancelled = true;

            if (url) {
                URL.revokeObjectURL(url);
            }
        };
    }, [resource.id, resource.type, resource.previewable]);

    if (resource.type === 'text') {
        return (
            <Card className="space-y-3">
                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            void navigator.clipboard
                                .writeText(resource.body ?? '')
                                .then(() => toast.success('Copied.'))
                        }
                    >
                        <Copy className="size-4" /> Copy
                    </Button>
                </div>
                <p className="text-sm break-words whitespace-pre-wrap text-slate-800">
                    {resource.body}
                </p>
            </Card>
        );
    }

    if (resource.type === 'file') {
        return (
            <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-600">
                        {resource.file_name} · {fileSize(resource.file_size)}
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            void downloadFile(
                                `/crm/resources/${resource.id}/file`,
                                resource.file_name ?? 'file',
                            ).catch((error: Error) =>
                                toast.error(error.message),
                            )
                        }
                    >
                        <Download className="size-4" /> Download
                    </Button>
                </div>
                {failed ? (
                    <p className="text-sm text-red-600">
                        The preview could not be loaded. Use Download.
                    </p>
                ) : blobUrl ? (
                    resource.mime === 'application/pdf' ? (
                        <iframe
                            title={resource.title}
                            src={blobUrl}
                            className="h-[70vh] w-full rounded-xl border border-slate-200"
                        />
                    ) : (
                        <img
                            src={blobUrl}
                            alt={resource.title}
                            className="max-h-[70vh] rounded-xl"
                        />
                    )
                ) : resource.previewable ? (
                    <Skeleton className="h-64 w-full" />
                ) : (
                    <p className="text-sm text-slate-500">
                        This type of file cannot be previewed. Download it to
                        open.
                    </p>
                )}
            </Card>
        );
    }

    return (
        <Card className="space-y-3">
            {resource.embed_url ? (
                <iframe
                    title={resource.title}
                    src={resource.embed_url}
                    allow="fullscreen; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                    className="aspect-video min-h-80 w-full rounded-xl border border-slate-200"
                />
            ) : (
                <p className="text-sm text-slate-500">
                    This page cannot be shown inside the CRM. Open it in a new
                    tab.
                </p>
            )}
            {resource.url ? (
                <Button asChild variant="outline" size="sm">
                    <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <ExternalLink className="size-4" /> Open in a new tab
                    </a>
                </Button>
            ) : null}
        </Card>
    );
}

function ViewersList({ id }: { id: number }) {
    const { data, isLoading } = useGetCrmResourceViewersQuery(id);

    return (
        <ModalContent title="Who opened it" description="Newest first.">
            {isLoading ? (
                <p className="text-sm text-slate-500">Loading...</p>
            ) : data && data.viewers.length > 0 ? (
                <ul className="max-h-96 space-y-2 overflow-y-auto">
                    {data.viewers.map((viewer, index) => (
                        <li
                            key={index}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                        >
                            <strong>{viewer.user}</strong>
                            <span className="text-slate-500">
                                {viewer.views}× ·{' '}
                                {formatDateTime(viewer.last_viewed_at)}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-slate-500">
                    Nobody has opened it yet.
                </p>
            )}
        </ModalContent>
    );
}
