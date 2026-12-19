import { Play } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';

export default function TileMany() {
  return (
    <div className="w-full bg-notch-frame p-6 sm:p-12">
      <NotchTile className="mx-auto max-w-lg">
        <NotchTileContent className="px-8 py-24">
          <h3 className="text-3xl font-extrabold tracking-tight">Episode 12</h3>
          <p className="mt-2 opacity-75">Building a speaker from scrap plywood.</p>
        </NotchTileContent>
        <NotchDock placement="top-left">
          <span className="rounded-full bg-notch-control px-5 py-3 font-mono text-xs font-bold text-notch-control-foreground">38 min</span>
        </NotchDock>
        <NotchDock placement="bottom-right"><NotchButton>Play <Play /></NotchButton></NotchDock>
      </NotchTile>
    </div>
  );
}
