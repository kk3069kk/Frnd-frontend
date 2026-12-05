import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { ChatIcon, SparkIcon, UserIcon } from './Icons';
import MatchModal from './MatchModal';

export default function Layout() {
  const { user } = useAuth();
  const socket = useSocket();
  const location = useLocation();
  const [matchPopup, setMatchPopup] = useState(null);
  const [unread, setUnread] = useState(false);

  const onChatScreens = location.pathname.startsWith('/matches') || location.pathname.startsWith('/chat');

  useEffect(() => {
    if (onChatScreens) setUnread(false);
  }, [onChatScreens]);

  useEffect(() => {
    if (!socket) return undefined;
    const onMatch = (data) => {
      setMatchPopup(data);
      setUnread(true);
    };
    const onMessage = (msg) => {
      if (msg.sender !== user?._id && !window.location.pathname.startsWith('/chat')) setUnread(true);
    };
    socket.on('match', onMatch);
    socket.on('message', onMessage);
    return () => {
      socket.off('match', onMatch);
      socket.off('message', onMessage);
    };
  }, [socket, user?._id]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/profile" className="nav-btn" aria-label="Profile">
          <UserIcon />
        </NavLink>
        <NavLink to="/" end className="brand" aria-label="Discover">
          <SparkIcon width={26} height={26} />
          <span>spark</span>
        </NavLink>
        <NavLink to="/matches" className="nav-btn" aria-label="Matches and messages">
          <ChatIcon />
          {unread && <span className="dot" />}
        </NavLink>
      </header>
      <main className="screen">
        <Outlet context={{ showMatch: setMatchPopup }} />
      </main>
      {matchPopup && (
        <MatchModal
          me={user}
          other={matchPopup.user}
          matchId={matchPopup.matchId}
          onClose={() => setMatchPopup(null)}
        />
      )}
    </div>
  );
}
