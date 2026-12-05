import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Avatar from '../components/Avatar';
import { BackIcon, SendIcon } from '../components/Icons';

const addUnique = (list, msg) => (list.some((m) => m._id === msg._id) ? list : [...list, msg]);
const clock = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Chat() {
  const { matchId } = useParams();
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const lastTypingSent = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setMatch(null);
    setMessages([]);
    Promise.all([api.get(`/matches/${matchId}`), api.get(`/matches/${matchId}/messages`)])
      .then(([m, msgs]) => {
        if (cancelled) return;
        setMatch(m.data.match);
        setMessages(msgs.data.messages);
      })
      .catch((err) => !cancelled && setError(errMsg(err)));
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  useEffect(() => {
    if (!socket) return undefined;
    let typingTimer;
    const onMessage = (msg) => {
      if (msg.match !== matchId) return;
      setMessages((list) => addUnique(list, msg));
      if (msg.sender !== user?._id) setTyping(false);
    };
    const onTyping = (d) => {
      if (d.matchId !== matchId) return;
      setTyping(true);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setTyping(false), 2500);
    };
    const onUnmatch = (d) => d.matchId === matchId && navigate('/matches', { replace: true });
    socket.on('message', onMessage);
    socket.on('typing', onTyping);
    socket.on('unmatch', onUnmatch);
    return () => {
      clearTimeout(typingTimer);
      socket.off('message', onMessage);
      socket.off('typing', onTyping);
      socket.off('unmatch', onUnmatch);
    };
  }, [socket, matchId, user?._id, navigate]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typing]);

  const onChange = (e) => {
    setText(e.target.value);
    if (socket && Date.now() - lastTypingSent.current > 1500) {
      lastTypingSent.current = Date.now();
      socket.emit('typing', { matchId });
    }
  };

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText('');
    try {
      const { data } = await api.post(`/matches/${matchId}/messages`, { text: body });
      setMessages((list) => addUnique(list, data.message));
    } catch (err) {
      setText(body);
      setError(errMsg(err));
    }
  };

  const unmatch = async () => {
    if (!window.confirm(`Unmatch ${match?.user?.name}? This deletes your conversation.`)) return;
    try {
      await api.delete(`/matches/${matchId}`);
      navigate('/matches', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    }
  };

  if (error && !match) {
    return (
      <div className="empty">
        <h2>Can&rsquo;t open this chat</h2>
        <p>{error}</p>
        <Link className="btn btn-primary" to="/matches">
          Back to matches
        </Link>
      </div>
    );
  }
  if (!match) return <div className="center"><div className="pulse" /></div>;

  const other = match.user;

  return (
    <div className="chat">
      <div className="chat-header">
        <button className="icon-btn" onClick={() => navigate('/matches')} aria-label="Back">
          <BackIcon />
        </button>
        <Avatar user={other} size={40} />
        <div className="chat-title">
          <strong>{other.name}</strong>
          <span>{typing ? 'typing…' : `${other.age}`}</span>
        </div>
        <button className="btn btn-small btn-ghost" onClick={unmatch}>
          Unmatch
        </button>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-intro">
            <Avatar user={other} size={96} />
            <p>
              You matched with <strong>{other.name}</strong>. Say hello!
            </p>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.sender === user?._id;
          return (
            <div key={m._id} className={`bubble-row ${mine ? 'mine' : ''}`}>
              <div className="bubble">
                {m.text}
                <time>{clock(m.createdAt)}</time>
              </div>
            </div>
          );
        })}
        {typing && (
          <div className="bubble-row">
            <div className="bubble typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && <div className="alert">{error}</div>}
      <form className="chat-input" onSubmit={send}>
        <input
          value={text}
          onChange={onChange}
          placeholder="Type a message"
          maxLength={1000}
          autoFocus
        />
        <button className="send-btn" disabled={!text.trim()} aria-label="Send">
          <SendIcon width={20} height={20} />
        </button>
      </form>
    </div>
  );
}
