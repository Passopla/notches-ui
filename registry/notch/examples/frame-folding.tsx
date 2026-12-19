'use client';

import * as React from 'react';

import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchFrame, NotchPanel, NotchSlot } from '@/registry/notch/ui/notch-frame';

export default function FrameFolding() {
  const [open, setOpen] = React.useState(false);
  return (
    <NotchFrame className="h-[420px] w-full">
      <NotchPanel className="p-10 text-2xl font-bold">The edge follows the tray.</NotchPanel>
      <NotchSlot placement="bottom" className="w-72 max-w-[80%] flex-col items-stretch gap-0">
        <div
          className={`grid transition-[grid-template-rows] duration-(--notch-duration) ease-(--notch-ease) ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        >
          <div className={`min-h-0 overflow-hidden ${open ? '' : 'invisible'}`}>
            <p className="mb-2 h-32 rounded-[22px] bg-notch-control p-5 text-sm text-notch-control-foreground">Anything can go in here.</p>
          </div>
        </div>
        <NotchButton aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close tray' : 'Open tray'}</NotchButton>
      </NotchSlot>
    </NotchFrame>
  );
}
