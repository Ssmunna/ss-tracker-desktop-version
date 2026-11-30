/** 185 -> "3:05", 3725 -> "1:02:05". */
export function formatDuration(seconds: number | null | undefined): string {
    if (!seconds) {
        return '';
    }

    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const pad = (value: number) => String(value).padStart(2, '0');

    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** "3:05" -> 185, "1:02:05" -> 3725, "90" -> 90 seconds. Returns null for anything else. */
export function parseDuration(text: string): number | null {
    const value = text.trim();

    if (!/^\d+(:\d{1,2}){0,2}$/.test(value)) {
        return null;
    }

    const parts = value.split(':').map(Number);

    if (parts.slice(1).some((part) => part > 59)) {
        return null;
    }

    return parts.reduce((total, part) => total * 60 + part, 0);
}

/** ISO date-time -> the `YYYY-MM-DDTHH:mm` a datetime-local input wants, in local time. */
export function toLocalInput(iso: string | null | undefined): string {
    if (!iso) {
        return '';
    }

    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A datetime-local value -> what the API takes ("YYYY-MM-DD HH:mm"). */
export const toApiDateTime = (local: string) => local.replace('T', ' ');

export const whatsappLink = (number: string) =>
    `https://wa.me/${number.startsWith('0') ? `88${number}` : number}`;

export const money = (value: number) => Math.round(value).toLocaleString();
