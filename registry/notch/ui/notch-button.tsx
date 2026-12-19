import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

export const notchButtonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 font-mono text-[11px] font-bold tracking-[0.14em] whitespace-nowrap uppercase transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-notch-control-foreground focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[18px]',
  {
    variants: {
      // --notch-control-radius is fully round unless a theme squares it off.
      shape: { pill: 'rounded-(--notch-control-radius)', circle: 'rounded-(--notch-control-radius)' },
      size: { default: 'h-13', sm: 'h-10' },
      tone: {
        control: 'bg-notch-control text-notch-control-foreground hover:bg-notch-control-hover hover:text-notch-control-hover-foreground aria-pressed:bg-notch-control-hover aria-pressed:text-notch-control-hover-foreground focus-visible:hover:ring-notch-control-hover-foreground focus-visible:aria-pressed:ring-notch-control-hover-foreground',
        accent: 'bg-notch-accent text-notch-accent-foreground hover:bg-notch-accent/90 focus-visible:ring-notch-accent-foreground',
        panel: 'bg-notch-panel-foreground text-notch-panel hover:bg-notch-panel-foreground/85 focus-visible:ring-notch-panel',
      },
    },
    compoundVariants: [
      { shape: 'pill', size: 'default', className: 'px-5.5' },
      { shape: 'pill', size: 'sm', className: 'px-4' },
      { shape: 'circle', size: 'default', className: 'w-13' },
      { shape: 'circle', size: 'sm', className: 'w-10' },
    ],
    defaultVariants: { shape: 'pill', size: 'default', tone: 'control' },
  },
);

type CommonProps = React.ComponentPropsWithoutRef<'button'> & { asChild?: boolean }
  & Pick<VariantProps<typeof notchButtonVariants>, 'size' | 'tone'>;

/** A circle only holds an icon, so it has to be given a name. */
export type NotchButtonProps = CommonProps
  & ({ shape?: 'pill' } | { shape: 'circle'; 'aria-label': string });

export const NotchButton = React.forwardRef<HTMLButtonElement, NotchButtonProps>(
  function NotchButton({ className, shape, size, tone, asChild, type, ...props }, ref) {
    const Comp = asChild ? Slot.Root : 'button';
    return (
      <Comp
        ref={ref}
        data-slot="notch-button"
        type={asChild ? type : type ?? 'button'}
        className={cn(notchButtonVariants({ shape, size, tone }), className)}
        {...props}
      />
    );
  },
);
