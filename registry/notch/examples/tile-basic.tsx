import { ArrowUpRight } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';

export default function TileBasic() {
  return (
    <div className="w-full bg-notch-frame p-6 sm:p-12">
      <NotchTile className="mx-auto max-w-md">
        <NotchTileContent className="p-8 pb-20">
          <h3 className="text-3xl font-extrabold tracking-tight">Field notes</h3>
          <p className="mt-2 opacity-75">What we learned from a month of testing on site.</p>
        </NotchTileContent>
        <NotchDock placement="bottom-right">
          <NotchButton shape="circle" aria-label="Read field notes"><ArrowUpRight /></NotchButton>
        </NotchDock>
      </NotchTile>
    </div>
  );
}
