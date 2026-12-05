import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import SwipeCard from '../components/SwipeCard';
import { HeartIcon, RefreshIcon, XIcon } from '../components/Icons';

export default function Discover() {
  const { user } = useAuth();
  const { showMatch } = useOutletContext();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const topCard = useRef(null);
  const fetching = useRef(false);
  const swiped = useRef(new Set()); // ids swiped this session, in case the feed returns them again

  const loadMore = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    try {
      const { data } = await api.get('/users/feed');
      setQueue((q) => {
        const have = new Set(q.map((u) => u._id));
        return [...q, ...data.users.filter((u) => !have.has(u._id) && !swiped.current.has(u._id))];
      });
      setError('');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      fetching.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMore();
  }, [loadMore]);

  // Top up the deck before it runs out.
  useEffect(() => {
    if (!loading && queue.length < 3) loadMore();
  }, [queue.length, loading, loadMore]);

  const handleSwipe = useCallback(
    async (profile, dir) => {
      swiped.current.add(profile._id);
      setQueue((q) => q.filter((u) => u._id !== profile._id));
      try {
        if (dir === 'right') {
          const { data } = await api.post(`/users/${profile._id}/like`);
          if (data.matched) showMatch({ matchId: data.matchId, user: data.user });
        } else {
          await api.post(`/users/${profile._id}/pass`);
        }
      } catch (err) {
        setError(errMsg(err));
      }
    },
    [showMatch]
  );

  // Arrow keys swipe too.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') topCard.current?.swipe('left');
      if (e.key === 'ArrowRight') topCard.current?.swipe('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const resetPasses = async () => {
    setLoading(true);
    try {
      await api.delete('/users/me/passes');
      swiped.current.clear();
      await loadMore();
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  const visible = queue.slice(0, 3);

  return (
    <div className="discover">
      {user && user.photos.length === 0 && (
        <Link to="/profile" className="banner">
          Add a photo so people can see you →
        </Link>
      )}
      {error && <div className="alert">{error}</div>}

      <div className="deck">
        {loading && queue.length === 0 && <div className="deck-empty"><div className="pulse" /></div>}

        {!loading && queue.length === 0 && (
          <div className="deck-empty">
            <h2>You&rsquo;ve seen everyone</h2>
            <p>Check back later, or give the people you passed another look.</p>
            <button className="btn btn-primary" onClick={resetPasses}>
              <RefreshIcon width={18} height={18} /> Show passed profiles
            </button>
          </div>
        )}

        {visible
          .map((u, i) => (
            <SwipeCard
              key={u._id}
              ref={i === 0 ? topCard : null}
              user={u}
              isTop={i === 0}
              depth={i}
              onSwipe={handleSwipe}
            />
          ))
          .reverse()}
      </div>

      <div className="actions">
        <button
          className="action action-nope"
          aria-label="Pass"
          disabled={!queue.length}
          onClick={() => topCard.current?.swipe('left')}
        >
          <XIcon width={30} height={30} />
        </button>
        <button
          className="action action-like"
          aria-label="Like"
          disabled={!queue.length}
          onClick={() => topCard.current?.swipe('right')}
        >
          <HeartIcon width={32} height={32} />
        </button>
      </div>
    </div>
  );
}
