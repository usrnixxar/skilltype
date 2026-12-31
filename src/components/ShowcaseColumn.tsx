import { Gift } from 'lucide-react';
import { AdminProfile } from './AdminProfile';
import { GiftSlider } from './GiftSlider';
import { TopAchievement } from './TopAchievement';

/** Desktop: top achievement, rotating gifts and, at the bottom, the admin profile beside the game, without card backgrounds. */
export function ShowcaseColumn() {
  return (
    <aside className="showcase-column" aria-label="Showcase">
      <h3 className="showcase-heading"><Gift size={12} aria-hidden="true" /> GIFT SHOWCASE</h3>
      <TopAchievement />
      <GiftSlider />
      <AdminProfile variant="plain" />
    </aside>
  );
}
