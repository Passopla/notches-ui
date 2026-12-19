import { NotchTab, NotchTabs, NotchTabsContent, NotchTabsList } from '@/registry/notch/ui/notch-tabs';

const views = [
  { value: 'plan', label: 'Plan', text: 'Draw the room and place the parts.' },
  { value: 'schedule', label: 'Schedule', text: 'See who is on site, day by day.' },
  { value: 'cost', label: 'Cost', text: 'Track quotes against the budget.' },
];

export default function TabsBasic() {
  return (
    <NotchTabs defaultValue="plan" className="w-full bg-notch-frame p-6 sm:p-10">
      <NotchTabsList aria-label="Project views">
        {views.map((view) => <NotchTab key={view.value} value={view.value}>{view.label}</NotchTab>)}
      </NotchTabsList>
      {views.map((view) => (
        <NotchTabsContent key={view.value} value={view.value} className="mt-3 rounded-(--notch-radius) bg-notch-panel p-8 text-lg text-notch-panel-foreground">
          {view.text}
        </NotchTabsContent>
      ))}
    </NotchTabs>
  );
}
