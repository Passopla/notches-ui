import { ArrowLeft, Search, Settings } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchFrame, NotchPanel, NotchSlot } from '@/registry/notch/ui/notch-frame';

export default function FrameBasic() {
  return (
    <NotchFrame className="h-[420px] w-full">
      <NotchPanel className="grid place-items-center p-20 text-center text-2xl font-bold">Your content</NotchPanel>
      <NotchSlot placement="top-left">
        <NotchButton shape="circle" aria-label="Back"><ArrowLeft /></NotchButton>
      </NotchSlot>
      <NotchSlot placement="top-right">
        <NotchButton shape="circle" aria-label="Search"><Search /></NotchButton>
        <NotchButton shape="circle" aria-label="Settings"><Settings /></NotchButton>
      </NotchSlot>
      <NotchSlot placement="bottom">
        <NotchButton>Continue</NotchButton>
      </NotchSlot>
    </NotchFrame>
  );
}
