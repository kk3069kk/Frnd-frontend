import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Avatar from '../components/Avatar';

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

export default function Matches() {
  const { user } = useAuth();
  const socket = useSocket();
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get('/matches')
      .then(({ data }) => setMatches(data.matches))
      .catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    ['match', 'message', 'unmatch'].forEach((ev) => socket.on(ev, load));
    return () => ['match', 'message', 'unmatch'].forEach((ev) => socket.off(ev, load));
  }, [socket, load]);

  if (error) return <div className="alert">{error}</div>;
  if (!matches) return <div className="center"><div className="pulse" /></div>;

  const fresh = matches.filter((m) => !m.lastMessage);
  const convos = matches.filter((m) => m.lastMessage);

  if (matches.length === 0) {
    return (
      <div className="empty">
        <h2>No matches yet</h2>
        <p>When you and someone both swipe right, they&rsquo;ll show up here.</p>
        <Link to="/" className="btn btn-primary">
          Start swiping
        </Link>
      </div>
    );
  }

  return (
    <div className="matches">
      {fresh.length > 0 && (
        <section>
          <h3 className="section-title">New matches</h3>
          <div className="new-matches">
            {fresh.map((m) => (
              <Link key={m._id} to={`/chat/${m._id}`} className="new-match">
                <Avatar user={m.user} size={72} />
                <span>{m.user.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {convos.length > 0 && (
        <section>
          <h3 className="section-title">Messages</h3>
          <ul className="convo-list">
            {convos.map((m) => {
              const mine = m.lastMessage.sender === user?._id;
              return (
                <li key={m._id}>
                  <Link to={`/chat/${m._id}`} className="convo">
                    <Avatar user={m.user} size={56} />
                    <div className="convo-body">
                      <div className="convo-top">
                        <strong>{m.user.name}</strong>
                        <time>{timeAgo(m.lastMessage.createdAt)}</time>
                      </div>
                      <p className={mine ? '' : 'their-turn'}>
                        {mine && 'You: '}
                        {m.lastMessage.text}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
