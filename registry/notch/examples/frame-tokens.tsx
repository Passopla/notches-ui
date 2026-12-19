import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchFrame, NotchPanel, NotchSlot } from '@/registry/notch/ui/notch-frame';

export default function FrameTokens() {
  return (
    <NotchFrame className="h-[320px] w-full [--notch-gap:14px] [--notch-radius:8px] [--notch-thickness:18px]">
      <NotchPanel className="grid place-items-center text-2xl font-bold">Thicker, wider, squarer</NotchPanel>
      <NotchSlot placement="top-left"><NotchButton className="rounded-lg">Menu</NotchButton></NotchSlot>
      <NotchSlot placement="right"><NotchButton className="rounded-lg">Next</NotchButton></NotchSlot>
    </NotchFrame>
  );
}
