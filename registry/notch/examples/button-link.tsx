import { ArrowRight } from 'lucide-react';

import { NotchButton } from '@/registry/notch/ui/notch-button';

export default function ButtonLink() {
  return (
    <div className="grid w-full place-items-center bg-notch-frame p-10">
      <NotchButton asChild>
        <a href="#details">Read the details <ArrowRight /></a>
      </NotchButton>
    </div>
  );
}
