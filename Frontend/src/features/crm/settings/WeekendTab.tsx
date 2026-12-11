import { useState } from 'react';

import {
    useGetCrmWeekendQuery,
    useSaveCrmWeekendMutation,
} from '@/api/endpoints/crm';
import type { CrmWeekend } from '@/api/crm-types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ErrorState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useRun } from '@/hooks/useRun';

const DAYS = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
];

function dayNames(days: number[]) {
    return days.length > 0 ? days.map((day) => DAYS[day]).join(', ') : 'none';
}

/** The CRM's own weekly days off: no KPI target is due on them and no morning digest goes out. */
export function WeekendTab() {
    const { data, isLoading, isError, refetch } = useGetCrmWeekendQuery();

    if (isLoading) {
        return <Skeleton className="h-64 w-full" />;
    }

    if (isError || !data) {
        return (
            <ErrorState
                title="Could not load the weekend"
                description="Try again in a moment."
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

    return <WeekendForm key={data.weekly_holidays.join()} data={data} />;
}

function WeekendForm({ data }: { data: CrmWeekend }) {
    const run = useRun();
    const [save, { isLoading: saving }] = useSaveCrmWeekendMutation();
    const [days, setDays] = useState<number[]>(data.weekly_holidays);

    return (
        <Card className="max-w-xl space-y-4">
            <div>
                <h2 className="text-base font-bold text-slate-900">
                    CRM weekend
                </h2>
                <p className="text-sm text-slate-500">
                    The days of the week the telesales team is off. No daily KPI
                    target is due on them and no follow-up digest is sent. Dated
                    holidays stay shared with the company.
                </p>
            </div>
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                {data.follows_company
                    ? `Following the company weekend (${dayNames(data.company_weekly_holidays)}) until you save your own.`
                    : `Company weekend: ${dayNames(data.company_weekly_holidays)}. The CRM uses its own.`}
            </p>
            <ul className="grid grid-cols-2 gap-x-4">
                {DAYS.map((name, index) => (
                    <li key={name}>
                        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-700 lg:min-h-9">
                            <Checkbox
                                checked={days.includes(index)}
                                onCheckedChange={(value) =>
                                    setDays((current) =>
                                        value === true
                                            ? [...current, index]
                                            : current.filter(
                                                  (day) => day !== index,
                                              ),
                                    )
                                }
                            />
                            {name}
                        </label>
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-2">
                <Button
                    loading={saving}
                    onClick={() =>
                        void run(save({ weekly_holidays: [...days].sort() }))
                    }
                >
                    Save weekend
                </Button>
                {!data.follows_company ? (
                    <Button
                        variant="outline"
                        disabled={saving}
                        onClick={() =>
                            void run(save({ weekly_holidays: null }))
                        }
                    >
                        Use the company weekend
                    </Button>
                ) : null}
            </div>
        </Card>
    );
}
