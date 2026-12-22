import { ArrowUpRight } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';

export default function TileEdge() {
  return (
    <div className="w-full bg-notch-frame p-6 sm:p-12">
      <NotchTile className="mx-auto max-w-md [--notch-blur:100] [--notch-spread:20px]">
        <NotchTileContent className="p-9 pb-24">
          <h3 className="text-3xl font-extrabold tracking-tight">Night shift</h3>
          <p className="mt-2 opacity-75">The edge breaks up into grain. The middle stays solid.</p>
        </NotchTileContent>
        <NotchDock placement="bottom-right">
          <NotchButton shape="circle" aria-label="Read night shift"><ArrowUpRight /></NotchButton>
        </NotchDock>
      </NotchTile>
    </div>
  );
}
