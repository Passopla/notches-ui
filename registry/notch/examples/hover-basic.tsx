import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchFrame, NotchPanel, NotchSlot } from '@/registry/notch/ui/notch-frame';
import { NotchHover } from '@/registry/notch/ui/notch-hover';

export default function HoverBasic() {
  return (
    <NotchFrame className="h-[360px] w-full [--notch-blur-hover:1] [--notch-blur:100] [--notch-grain:20]">
      <NotchPanel>
        <NotchHover>
          <p className="grid min-h-full place-items-center p-16 text-center text-5xl font-bold tracking-tight text-balance">Move the pointer over this.</p>
        </NotchHover>
      </NotchPanel>
      <NotchSlot placement="top-left"><NotchButton>Sharp</NotchButton></NotchSlot>
      <NotchSlot placement="bottom-right"><NotchButton>Sharp too</NotchButton></NotchSlot>
    </NotchFrame>
  );
}
