import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchFrame, NotchPanel, NotchSlot } from '@/registry/notch/ui/notch-frame';

export default function FrameEdge() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      <NotchFrame className="h-[320px] [--notch-blur:100] [--notch-grain:100] [--notch-spread:36px]">
        <NotchPanel className="grid place-items-center text-2xl font-bold">Grain</NotchPanel>
        <NotchSlot placement="top-left"><NotchButton>Menu</NotchButton></NotchSlot>
        <NotchSlot placement="bottom-right"><NotchButton>Next</NotchButton></NotchSlot>
      </NotchFrame>
      <NotchFrame className="h-[320px] [--notch-blur:100] [--notch-grain:0] [--notch-spread:36px]">
        <NotchPanel className="grid place-items-center text-2xl font-bold">Smooth</NotchPanel>
        <NotchSlot placement="top-left"><NotchButton>Menu</NotchButton></NotchSlot>
        <NotchSlot placement="bottom-right"><NotchButton>Next</NotchButton></NotchSlot>
      </NotchFrame>
    </div>
  );
}
