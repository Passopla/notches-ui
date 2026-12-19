import { Check, Plus } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';

export default function ButtonShapes() {
  return (
    <div className="grid w-full gap-6 bg-notch-frame p-6 sm:p-10">
      <div className="flex flex-wrap items-center gap-3">
        <NotchButton>Save</NotchButton>
        <NotchButton tone="accent">Publish <Check /></NotchButton>
        <NotchButton shape="circle" aria-label="Add"><Plus /></NotchButton>
        <NotchButton size="sm">Small</NotchButton>
        <NotchButton size="sm" shape="circle" aria-label="Add"><Plus /></NotchButton>
        <NotchButton disabled>Not yet</NotchButton>
      </div>
      <div className="rounded-(--notch-radius) bg-notch-panel p-6">
        <NotchButton tone="panel">On the panel</NotchButton>
      </div>
    </div>
  );
}
