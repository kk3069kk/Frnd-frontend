import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { imgUrl } from '../api';

const THRESHOLD = 110; // px of horizontal drag needed to count as a swipe
const FLY_MS = 300;

const SwipeCard = forwardRef(function SwipeCard({ user, isTop, depth, onSwipe }, ref) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState(null); // 'left' | 'right'
  const [photoIdx, setPhotoIdx] = useState(0);
  const cardRef = useRef(null);
  const drag = useRef(null);
  const posRef = useRef(pos);
  posRef.current = pos;

  const photos = user.photos?.length ? user.photos : [null];

  const fly = useCallback(
    (dir) => {
      if (leaving) return;
      setLeaving(dir);
      setTimeout(() => onSwipe(user, dir), FLY_MS);
    },
    [leaving, onSwipe, user]
  );

  useImperativeHandle(ref, () => ({ swipe: fly }), [fly]);

  const onPointerDown = (e) => {
    if (!isTop || leaving || e.button > 0) return;
    cardRef.current.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
    setDragging(true);
  };

  const onPointerMove = (e) => {
    if (!drag.current) return;
    const x = e.clientX - drag.current.x;
    const y = e.clientY - drag.current.y;
    if (Math.abs(x) > 6 || Math.abs(y) > 6) drag.current.moved = true;
    setPos({ x, y });
  };

  const onPointerUp = (e) => {
    if (!drag.current) return;
    const { moved } = drag.current;
    drag.current = null;
    setDragging(false);

    if (!moved) {
      // A tap: left half = previous photo, right half = next photo.
      const rect = cardRef.current.getBoundingClientRect();
      const next = e.clientX - rect.left > rect.width / 2;
      setPhotoIdx((i) => (next ? Math.min(i + 1, photos.length - 1) : Math.max(i - 1, 0)));
      setPos({ x: 0, y: 0 });
      return;
    }
    const { x } = posRef.current;
    if (x > THRESHOLD) fly('right');
    else if (x < -THRESHOLD) fly('left');
    else setPos({ x: 0, y: 0 });
  };

  let { x, y } = pos;
  let rotate = x / 16;
  if (leaving) {
    const sign = leaving === 'right' ? 1 : -1;
    x = sign * (window.innerWidth + 300);
    rotate = sign * 30;
  }
  const transform = isTop
    ? `translate(${x}px, ${y}px) rotate(${rotate}deg)`
    : `translateY(${depth * 10}px) scale(${1 - depth * 0.04})`;

  const likeOpacity = leaving === 'right' ? 1 : Math.min(Math.max(pos.x / THRESHOLD, 0), 1);
  const nopeOpacity = leaving === 'left' ? 1 : Math.min(Math.max(-pos.x / THRESHOLD, 0), 1);
  const photo = photos[photoIdx];

  return (
    <div
      ref={cardRef}
      className={`card ${isTop ? 'card-top' : ''}`}
      style={{
        transform,
        transition: dragging ? 'none' : `transform ${FLY_MS}ms ease`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {photo ? (
        <img className="card-photo" src={imgUrl(photo)} alt={user.name} draggable={false} />
      ) : (
        <div className="card-photo card-photo-empty">{user.name?.[0]}</div>
      )}

      {photos.length > 1 && (
        <div className="photo-bars">
          {photos.map((p, i) => (
            <span key={p || i} className={i === photoIdx ? 'active' : ''} />
          ))}
        </div>
      )}

      <div className="stamp stamp-like" style={{ opacity: likeOpacity }}>
        LIKE
      </div>
      <div className="stamp stamp-nope" style={{ opacity: nopeOpacity }}>
        NOPE
      </div>

      <div className="card-info">
        <h2>
          {user.name} <span>{user.age}</span>
        </h2>
        {user.bio && <p>{user.bio}</p>}
        {user.interests?.length > 0 && (
          <div className="chips">
            {user.interests.slice(0, 5).map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export default SwipeCard;
