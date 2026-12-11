import * as TabsPrimitive from '@radix-ui/react-tabs';
import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

/**
 * Scrolls horizontally instead of wrapping, so no tab is ever cut off: the mouse wheel scrolls it
 * sideways, a thin scrollbar shows on wide screens and the chosen tab is brought into view.
 */
export function TabsList({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const list = ref.current;

        if (!list) {
            return;
        }

        const active = list.querySelector<HTMLElement>('[data-state=active]');

        if (active && list.scrollWidth > list.clientWidth) {
            list.scrollLeft = Math.max(
                0,
                active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2,
            );
        }

        // A mouse has no sideways wheel, so turn the vertical one into a sideways scroll.
        const onWheel = (event: WheelEvent) => {
            if (
                list.scrollWidth > list.clientWidth &&
                Math.abs(event.deltaY) > Math.abs(event.deltaX)
            ) {
                event.preventDefault();
                list.scrollLeft += event.deltaY;
            }
        };

        list.addEventListener('wheel', onWheel, { passive: false });

        return () => list.removeEventListener('wheel', onWheel);
    }, []);

    return (
        <TabsPrimitive.List
            ref={ref}
            className={cn(
                '-mx-4 flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-slate-200/90 px-4 sm:mx-0 sm:[scrollbar-width:thin] sm:px-0 [&::-webkit-scrollbar]:hidden sm:[&::-webkit-scrollbar]:block sm:[&::-webkit-scrollbar]:h-1.5 sm:[&::-webkit-scrollbar-thumb]:rounded-full sm:[&::-webkit-scrollbar-thumb]:bg-slate-300',
                className,
            )}
            {...props}
        />
    );
}

export function TabsTrigger({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
    return (
        <TabsPrimitive.Trigger
            className={cn(
                '-mb-px min-h-11 shrink-0 border-b-2 border-transparent px-3 py-2 text-xs font-bold text-slate-500 transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none data-[state=active]:border-brand data-[state=active]:text-brand-600 sm:min-h-10',
                className,
            )}
            {...props}
        />
    );
}

export function TabsContent({
    className,
    ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
    return (
        <TabsPrimitive.Content
            className={cn('pt-4 focus:outline-none', className)}
            {...props}
        />
    );
}
