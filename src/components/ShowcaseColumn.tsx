import { AdminProfile } from './AdminProfile';
import { GiftSlider } from './GiftSlider';
import { TopAchievement } from './TopAchievement';

/** Desktop: gifts, top achievement and admin profile beside the game, without card backgrounds. */
export function ShowcaseColumn() {
  return (
    <aside className="showcase-column" aria-label="Showcase">
      <GiftSlider />
      <TopAchievement />
      <AdminProfile variant="plain" />
    </aside>
  );
}
