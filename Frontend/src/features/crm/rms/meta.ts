import {
    FileText,
    FileUp,
    Link2,
    PlayCircle,
    ScrollText,
    type LucideIcon,
} from 'lucide-react';

import type { CrmResourceType } from '@/api/crm-types';

export const TYPE_META: Record<
    CrmResourceType,
    { label: string; icon: LucideIcon }
> = {
    live_document: { label: 'Live document', icon: FileText },
    youtube: { label: 'YouTube video', icon: PlayCircle },
    link: { label: 'Link', icon: Link2 },
    file: { label: 'File', icon: FileUp },
    text: { label: 'Text', icon: ScrollText },
};

export const TYPE_OPTIONS = (
    Object.entries(TYPE_META) as Array<[CrmResourceType, { label: string }]>
).map(([value, meta]) => ({ value, label: meta.label }));

export const fileSize = (bytes: number | null) =>
    bytes === null
        ? ''
        : bytes > 1024 * 1024
          ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
          : `${Math.max(1, Math.round(bytes / 1024))} KB`;
