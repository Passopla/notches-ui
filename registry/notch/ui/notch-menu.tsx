'use client';

import * as React from 'react';
import { DropdownMenu } from 'radix-ui';

import { cn } from '@/lib/utils';

export const NotchMenu = DropdownMenu.Root;
export const NotchMenuTrigger = DropdownMenu.Trigger;

export const NotchMenuContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof DropdownMenu.Content>>(
  function NotchMenuContent({ className, sideOffset = 12, align = 'end', ...props }, ref) {
    return (
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          ref={ref}
          data-slot="notch-menu-content"
          sideOffset={sideOffset}
          align={align}
          collisionPadding={12}
          className={cn(
            'z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-48 overflow-y-auto rounded-(--notch-radius) bg-notch-control p-2 text-notch-control-foreground shadow-[0_0_0_var(--notch-gap)_var(--notch-frame)]',
            className,
          )}
          {...props}
        />
      </DropdownMenu.Portal>
    );
  },
);

export interface NotchMenuItemProps extends React.ComponentPropsWithoutRef<typeof DropdownMenu.Item> {
  /** For actions that delete or can't be undone. */
  destructive?: boolean;
}

export const NotchMenuItem = React.forwardRef<HTMLDivElement, NotchMenuItemProps>(
  function NotchMenuItem({ className, destructive, ...props }, ref) {
    return (
      <DropdownMenu.Item
        ref={ref}
        data-slot="notch-menu-item"
        className={cn(
          'flex min-h-11 cursor-pointer items-center gap-3 rounded-[calc(var(--notch-radius)-8px)] px-3.5 text-sm font-medium outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-45 data-highlighted:bg-notch-control-hover data-highlighted:text-notch-control-hover-foreground [&_svg]:size-4 [&_svg]:shrink-0',
          destructive && 'data-highlighted:bg-red-700 data-highlighted:text-white',
          className,
        )}
        {...props}
      />
    );
  },
);

export const NotchMenuSeparator = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof DropdownMenu.Separator>>(
  function NotchMenuSeparator({ className, ...props }, ref) {
    return <DropdownMenu.Separator ref={ref} className={cn('mx-3.5 my-2 h-px bg-current opacity-15', className)} {...props} />;
  },
);
