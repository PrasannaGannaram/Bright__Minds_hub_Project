import React, { useState, useEffect } from 'react';
import { AppBar, Toolbar, Typography, IconButton, Menu, MenuItem, Tabs, Tab, Box, Avatar, Button, Badge, Snackbar, Alert } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import MessageIcon from '@mui/icons-material/Message';
import EventIcon from '@mui/icons-material/Event';
import PeopleIcon from '@mui/icons-material/People';
import PostAddIcon from '@mui/icons-material/PostAdd';
import AccountCircle from '@mui/icons-material/AccountCircle';
import Posts from '../components/Posts';
import Network from '../components/Network';
import Events from '../components/Events';
import Messaging from '../components/Messaging';
import Notifications from '../components/Notifications';
import Profile from '../components/Profile';
import { useSocket } from '../SocketContext';

const sections = [
  { label: 'Posts', icon: <PostAddIcon /> },
  { label: 'Network', icon: <PeopleIcon /> },
  { label: 'Events', icon: <EventIcon /> },
  { label: 'Messaging', icon: <MessageIcon /> },
  { label: 'Notifications', icon: <NotificationsIcon /> },
];

export default function Dashboard() {
  const [tab, setTab] = useState(0);
  const [anchorEl, setAnchorEl] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadLikes, setUnreadLikes] = useState(0);
  const [unreadPending, setUnreadPending] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [toast, setToast] = useState({ open: false, msg: '' });
  const [connections, setConnections] = useState([]);
  const socket = useSocket();

  // Fetch current user ID
  useEffect(() => {
    const fetchMe = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/user/me', { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        setCurrentUserId(data.id);
      } catch {
        setCurrentUserId(null);
      }
    };
    fetchMe();
  }, []);

  // Fetch unread likes
  const fetchUnreadLikes = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/likes/received', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const count = Array.isArray(data) ? data.filter(like => !like.isRead).length : 0;
      setUnreadLikes(count);
    } catch {
      setUnreadLikes(0);
    }
  };

  // Fetch unread pending requests
  const fetchUnreadPending = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/connections/pending', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const count = Array.isArray(data) ? data.filter(req => !req.isRead).length : 0;
      setUnreadPending(count);
    } catch {
      setUnreadPending(0);
    }
  };

  // Fetch unread messages
  const fetchUnreadMessages = async () => {
    if (!currentUserId) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/connections/my', { headers: { Authorization: `Bearer ${token}` } });
      const connections = await res.json();
      let totalUnread = 0;
      for (const conn of connections) {
        const msgRes = await fetch(`http://localhost:5000/api/messages/${conn.user.id}`, { headers: { Authorization: `Bearer ${token}` } });
        const msgs = await msgRes.json();
        // Count unread messages for this connection where the receiver is the current user
        totalUnread += Array.isArray(msgs) ? msgs.filter(msg => !msg.isRead && msg.receiverId === currentUserId).length : 0;
      }
      setUnreadMessages(totalUnread);
    } catch {
      setUnreadMessages(0);
    }
  };

  // Re-fetch unread messages whenever currentUserId changes
  useEffect(() => {
    fetchUnreadMessages();
    // eslint-disable-next-line
  }, [currentUserId]);

  // Fetch unread notification count
  const fetchUnread = React.useCallback(() => {
    async function getCount() {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/notifications/unread-count', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setUnreadNotifications(data.count || 0);
      } catch {
        setUnreadNotifications(0);
      }
    }
    getCount();
  }, []);

  // Aggregate unread counts
  const totalUnread = unreadLikes + unreadPending + unreadMessages + unreadNotifications;

  React.useEffect(() => {
    fetchUnreadLikes();
    fetchUnreadPending();
    fetchUnread();
  }, []);

  // Fetch connections (accepted)
  const fetchConnections = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/connections/my', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setConnections(data);
      return data;
    } catch {
      setConnections([]);
      return [];
    }
  };

  // Compare connections to find new accepter
  const prevConnectionsRef = React.useRef([]);

  React.useEffect(() => {
    prevConnectionsRef.current = connections;
  }, [connections]);

  React.useEffect(() => {
    if (!socket) return;
    const handleConnectionAccepted = async () => {
      const oldConnections = prevConnectionsRef.current;
      const newConnections = await fetchConnections();
      // Find new connection
      const newConn = newConnections.find(
        nc => !oldConnections.some(oc => oc.id === nc.id)
      );
      if (newConn && newConn.user && newConn.user.full_name) {
        setToast({ open: true, msg: `${newConn.user.full_name} accepted your friend request` });
      }
    };
    socket.on('connectionAccepted', handleConnectionAccepted);
    return () => socket.off('connectionAccepted', handleConnectionAccepted);
  }, [socket]);

  // Listen for newNotification event from socket
  React.useEffect(() => {
    if (!socket) return;
    socket.on('newNotification', fetchUnread);
    return () => socket.off('newNotification', fetchUnread);
  }, [socket, fetchUnread]);

  const handleTabChange = (_, newValue) => setTab(newValue);
  const handleProfileMenu = (e) => setAnchorEl(e.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/';
  };

  return (
    <Box sx={{ flexGrow: 1, minHeight: '100vh', background: 'linear-gradient(120deg, #f6f9fc 0%, #e3f0ff 100%)', pb: 6 }}>
      <AppBar position="sticky" sx={{ background: '#1976d2', boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)', mb: 3 }}>
        <Toolbar sx={{ minHeight: 64, px: 3 }}>
          <Typography variant="h6" sx={{ flexGrow: 0, fontWeight: 700, color: '#fff', mr: 4, letterSpacing: 1 }}>
            Bright Minds Hub
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <Tabs
              value={tab}
              onChange={handleTabChange}
              textColor="inherit"
              TabIndicatorProps={{ style: { background: '#fff' } }}
              sx={{
                minHeight: 48,
                ".MuiTab-root": {
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '1rem',
                  minWidth: 120,
                  letterSpacing: 0.5,
                },
                ".Mui-selected": {
                  color: '#fff',
                },
              }}
            >
              {sections.map((section, idx) => (
                idx === 4 ? (
                  <Tab key={section.label} icon={
                    <Badge badgeContent={totalUnread} color="error" overlap="circular" invisible={totalUnread === 0}>
                      {section.icon}
                    </Badge>
                  } label={section.label} sx={{ minHeight: 48 }} />
                ) : (
                  <Tab key={section.label} icon={section.icon} label={section.label} sx={{ minHeight: 48 }} />
                )
              ))}
            </Tabs>
          </Box>
          <IconButton color="inherit" onClick={handleProfileMenu} sx={{ ml: 2 }}>
            <Avatar sx={{ bgcolor: '#fff', color: '#1976d2' }}>
              <AccountCircle />
            </Avatar>
          </IconButton>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleCloseMenu}>
            <MenuItem onClick={() => { setProfileOpen(true); handleCloseMenu(); }}>Profile</MenuItem>
            <MenuItem onClick={handleLogout}>Logout</MenuItem>
          </Menu>
          {profileOpen && (
            <Box sx={{ position: 'fixed', top: 80, left: 0, right: 0, maxWidth: 420, mx: 'auto', zIndex: 1300, bgcolor: 'background.paper', boxShadow: 6, borderRadius: 2, p: 3 }}>
              <Profile onLogout={handleLogout} onClose={() => setProfileOpen(false)} />
            </Box>
          )}
        </Toolbar>
      </AppBar>
      <Box sx={{ p: 4 }}>
        {tab === 0 ? (
          <Posts />
        ) : tab === 1 ? (
          <Network />
        ) : tab === 2 ? (
          <Events />
        ) : tab === 3 ? (
          <Messaging />
        ) : tab === 4 ? (
          <Notifications />
        ) : (
          <>
            <Typography variant="h4" gutterBottom>
              {sections[tab].label}
            </Typography>
            <Typography color="text.secondary">
              Coming soon: {sections[tab].label} section.
            </Typography>
          </>
        )}
      </Box>
      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert onClose={() => setToast({ ...toast, open: false })} severity="success" sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
