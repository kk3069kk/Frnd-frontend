import { useNavigate } from 'react-router-dom';
import Avatar from './Avatar';

export default function MatchModal({ me, other, matchId, onClose }) {
  const navigate = useNavigate();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="match-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h1 className="match-title">It&rsquo;s a Match!</h1>
        <p className="match-sub">You and {other.name} liked each other.</p>
        <div className="match-avatars">
          <Avatar user={me} size={110} />
          <Avatar user={other} size={110} />
        </div>
        <button
          className="btn btn-primary btn-block"
          onClick={() => {
            onClose();
            navigate(`/chat/${matchId}`);
          }}
        >
          Send a message
        </button>
        <button className="btn btn-ghost btn-block" onClick={onClose}>
          Keep swiping
        </button>
      </div>
    </div>
  );
}
