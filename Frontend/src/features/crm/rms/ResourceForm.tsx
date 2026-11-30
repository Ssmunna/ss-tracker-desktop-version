import { useState } from 'react';
import { toast } from 'sonner';

import { errorMessage, fieldErrors } from '@/api/baseApi';
import {
    useGetCrmBootstrapQuery,
    useGetCrmMembersQuery,
    useSaveCrmResourceMutation,
} from '@/api/endpoints/crm';
import type { CrmResource, CrmResourceType } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { ModalClose, ModalContent } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/hooks/usePermissions';

import { TYPE_OPTIONS } from './meta';

/** Add or edit a resource. The type is chosen first and cannot change afterwards. */
export function ResourceForm({
    resource,
    onDone,
}: {
    resource: CrmResource | null;
    onDone: (saved: CrmResource) => void;
}) {
    const { can } = usePermissions();
    const { data: lists } = useGetCrmBootstrapQuery();
    // The CRM roles are listed with the team; managing resources does not need to manage the team.
    const roles = useGetCrmMembersQuery(undefined, {
        skip: !can('crm.members.manage'),
    });
    const [save, { isLoading }] = useSaveCrmResourceMutation();
    const [type, setType] = useState<CrmResourceType>(resource?.type ?? 'link');
    const [title, setTitle] = useState(resource?.title ?? '');
    const [description, setDescription] = useState(resource?.description ?? '');
    const [category, setCategory] = useState(
        resource?.category ? String(resource.category.id) : '',
    );
    const [url, setUrl] = useState(resource?.url ?? '');
    const [body, setBody] = useState(resource?.body ?? '');
    const [file, setFile] = useState<File | null>(null);
    const [audience, setAudience] = useState<'all' | 'roles'>(
        resource?.audience ?? 'all',
    );
    const [roleIds, setRoleIds] = useState<number[]>(
        resource?.roles.map((role) => role.id) ?? [],
    );
    const [notify, setNotify] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const roleOptions = roles.data?.roles ?? resource?.roles ?? [];

    const submit = async () => {
        const form = new FormData();
        form.set('title', title);
        form.set('description', description);

        if (!resource) {
            form.set('type', type);
        }

        if (category) {
            form.set('category_id', category);
        } else if (resource) {
            form.set('category_id', '');
        }

        if (type === 'live_document' || type === 'youtube' || type === 'link') {
            form.set('url', url);
        }

        if (type === 'text') {
            form.set('body', body);
        }

        if (type === 'file' && file) {
            form.set('file', file);
        }

        form.set('audience', audience);

        if (audience === 'roles') {
            roleIds.forEach((id) => form.append('role_ids[]', String(id)));
        }

        if (!resource && notify) {
            form.set('notify', '1');
        }

        try {
            const result = await save({ id: resource?.id, form }).unwrap();
            toast.success(result.message);
            onDone(result.resource);
        } catch (error) {
            const fields = fieldErrors(error);
            setErrors(fields);

            if (Object.keys(fields).length === 0) {
                toast.error(errorMessage(error));
            }
        }
    };

    return (
        <ModalContent
            size="lg"
            title={resource ? 'Edit resource' : 'Add resource'}
            footer={
                <>
                    <ModalClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </ModalClose>
                    <Button loading={isLoading} onClick={() => void submit()}>
                        {resource ? 'Save' : 'Add'}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
                <Field label="Type" required>
                    <Select
                        value={type}
                        disabled={resource !== null}
                        onValueChange={(value) =>
                            setType(value as CrmResourceType)
                        }
                        options={TYPE_OPTIONS}
                    />
                </Field>
                <Field label="Category" error={errors.category_id}>
                    <Select
                        value={category || undefined}
                        onValueChange={setCategory}
                        placeholder="None"
                        options={(lists?.resource_categories ?? []).map(
                            (c) => ({
                                value: String(c.id),
                                label: c.name,
                            }),
                        )}
                    />
                </Field>
                <div className="sm:col-span-2">
                    <Field label="Title" required error={errors.title}>
                        <Input
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                        />
                    </Field>
                </div>
                <div className="sm:col-span-2">
                    <Field label="Description" error={errors.description}>
                        <Textarea
                            rows={2}
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                        />
                    </Field>
                </div>

                {type === 'live_document' ||
                type === 'youtube' ||
                type === 'link' ? (
                    <div className="sm:col-span-2">
                        <Field
                            label={type === 'youtube' ? 'YouTube link' : 'Link'}
                            required
                            error={errors.url}
                            hint={
                                type === 'live_document'
                                    ? 'Google Docs, Sheets, Slides or Drive link. The document is not copied, so everyone always sees the latest version.'
                                    : undefined
                            }
                        >
                            <Input
                                type="url"
                                inputMode="url"
                                placeholder="https://"
                                value={url}
                                onChange={(event) => setUrl(event.target.value)}
                            />
                        </Field>
                    </div>
                ) : null}

                {type === 'text' ? (
                    <div className="sm:col-span-2">
                        <Field label="Text" required error={errors.body}>
                            <Textarea
                                rows={8}
                                value={body}
                                onChange={(event) =>
                                    setBody(event.target.value)
                                }
                            />
                        </Field>
                    </div>
                ) : null}

                {type === 'file' ? (
                    <div className="sm:col-span-2">
                        <Field
                            label={resource ? 'Replace file' : 'File'}
                            required={!resource}
                            error={errors.file}
                            hint="PDF, image, Word, Excel, PowerPoint or MP4, up to 20 MB."
                        >
                            <Input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4"
                                onChange={(event) =>
                                    setFile(event.target.files?.[0] ?? null)
                                }
                            />
                        </Field>
                    </div>
                ) : null}

                <Field label="Who can see it">
                    <Select
                        value={audience}
                        onValueChange={(value) =>
                            setAudience(value as 'all' | 'roles')
                        }
                        options={[
                            { value: 'all', label: 'Everyone in the CRM' },
                            { value: 'roles', label: 'Selected roles' },
                        ]}
                    />
                </Field>
                {audience === 'roles' ? (
                    <fieldset className="space-y-2">
                        <legend className="text-xs font-bold text-slate-700">
                            Roles
                        </legend>
                        {roleOptions.map((role) => (
                            <label
                                key={role.id}
                                className="flex items-center gap-2 text-sm"
                            >
                                <Checkbox
                                    checked={roleIds.includes(role.id)}
                                    onCheckedChange={(checked) =>
                                        setRoleIds((current) =>
                                            checked === true
                                                ? [...current, role.id]
                                                : current.filter(
                                                      (id) => id !== role.id,
                                                  ),
                                        )
                                    }
                                />
                                {role.name}
                            </label>
                        ))}
                        {errors.role_ids ? (
                            <p className="text-xs text-red-600">
                                {errors.role_ids}
                            </p>
                        ) : null}
                    </fieldset>
                ) : null}

                {!resource ? (
                    <div className="flex items-start justify-between gap-4 sm:col-span-2">
                        <div>
                            <p className="text-sm font-bold text-slate-900">
                                Notify
                            </p>
                            <p className="text-xs text-slate-500">
                                Send a notification to everyone who can see it.
                            </p>
                        </div>
                        <Switch
                            aria-label="Notify"
                            checked={notify}
                            onCheckedChange={setNotify}
                        />
                    </div>
                ) : null}
            </div>
        </ModalContent>
    );
}
