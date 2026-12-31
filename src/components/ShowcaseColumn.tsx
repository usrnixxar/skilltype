import { AdminProfile } from './AdminProfile';
import { GiftSlider } from './GiftSlider';
import { TopAchievement } from './TopAchievement';

/** Desktop: top achievement, rotating gifts and, at the bottom, the admin profile beside the game, without card backgrounds. */
export function ShowcaseColumn() {
  return (
    <aside className="showcase-column" aria-label="Showcase">
      <TopAchievement />
      <GiftSlider />
      <AdminProfile variant="plain" />
    </aside>
  );
}
