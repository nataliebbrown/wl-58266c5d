import { useNavigate, useSearchParams } from 'react-router-dom';
import { SearchOverlay } from '@/components/search/SearchOverlay';

/**
 * /search (and /search?q=John 3:16) is the same search as the header's:
 * Scripture passages and verses, lessons, insights and conversations.
 */
export default function Search() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const query = params.get('q') ?? '';

  // Cancel or Escape goes back where they came from (Home if they arrived here directly)
  const close = (navigating?: boolean) => {
    if (navigating) return; // a result was chosen; the app is already going there
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="relative h-full min-h-[60vh]">
      <SearchOverlay isOpen onClose={close} initialQuery={query} />
    </div>
  );
}
