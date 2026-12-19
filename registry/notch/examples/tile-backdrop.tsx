import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';

export default function TileBackdrop() {
  return (
    <div className="w-full bg-[repeating-linear-gradient(45deg,var(--notch-control)_0_14px,var(--notch-frame)_14px_28px)] p-6 sm:p-12">
      <NotchTile className="mx-auto max-w-md">
        <NotchTileContent className="p-8 pb-24 text-2xl font-bold">The stripes show through the bite.</NotchTileContent>
        <NotchDock placement="bottom-left"><NotchButton tone="accent">Got it</NotchButton></NotchDock>
      </NotchTile>
    </div>
  );
}
