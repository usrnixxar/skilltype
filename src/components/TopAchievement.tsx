import { useEffect, useState } from 'react';
import { Spinner } from './Loading';
import { fetchGiftSlides, GiftSlide, giftImageUrl } from '../utils/adminApi';

export function TopAchievement() {
  const [product, setProduct] = useState<GiftSlide | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let stopped = false;
    const refresh = async () => { try { const rows = await fetchGiftSlides('achievement'); if (!stopped) setProduct(rows[0] || null); } catch { /* Keep last successful product. */ } finally { if (!stopped) setLoading(false); } };
    void refresh(); const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => { stopped = true; clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  return <section className="top-achievement-wrap" aria-label="Top achievement"><div className="top-achievement-box">
    <span className="top-achievement-kicker">TOP ACHIEVEMENT</span>
    <div className="top-achievement-media">
      {product && <img src={giftImageUrl(product.image_path)} alt={product.title} className="top-achievement-image" draggable={false} onContextMenu={(event) => event.preventDefault()} />}
    </div>
    <div className="top-achievement-copy">
      <strong className="top-achievement-title">{product?.title || (loading ? <><Spinner />LOADING</> : 'COMING SOON')}</strong>
      <span className="top-achievement-subtitle">Complete 20 Waves to Win</span>
    </div></div></section>;
}
