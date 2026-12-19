'use client';

import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchMenu, NotchMenuContent, NotchMenuItem, NotchMenuSeparator, NotchMenuTrigger } from '@/registry/notch/ui/notch-menu';

export default function MenuBasic() {
  return (
    <div className="grid w-full place-items-center bg-notch-frame p-10 pb-64">
      <NotchMenu>
        <NotchMenuTrigger asChild>
          <NotchButton shape="circle" aria-label="Project menu"><Plus /></NotchButton>
        </NotchMenuTrigger>
        <NotchMenuContent align="center">
          <NotchMenuItem><Pencil /> Rename</NotchMenuItem>
          <NotchMenuItem><Copy /> Duplicate</NotchMenuItem>
          <NotchMenuSeparator />
          <NotchMenuItem destructive><Trash2 /> Delete</NotchMenuItem>
        </NotchMenuContent>
      </NotchMenu>
    </div>
  );
}
