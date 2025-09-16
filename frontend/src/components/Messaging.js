import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, List, ListItem, ListItemText, Divider, TextField, Button, Paper, Badge, Snackbar, Alert } from '@mui/material';
import axios from 'axios';
import { useSocket } from '../SocketContext';

export default function Messaging() {
  const [connections, setConnections] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [chatError, setChatError] = useState('');

  const [userId, setUserId] = useState(null);
  const [unread, setUnread] = useState({}); // { userId: count }
  const [toast, setToast] = useState({ open: false, msg: '' });
  const token = localStorage.getItem('token');
  const messagesEndRef = useRef(null);

  // Fetch logged-in user info
  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/user/me', { headers: { Authorization: `Bearer ${token}` } });
        setUserId(res.data.id);
      } catch {
        setUserId(null);
      }
    };
    fetchMe();
  }, [token]);

  const fetchConnections = async () => {
    const res = await axios.get('http://localhost:5000/api/connections/my', { headers: { Authorization: `Bearer ${token}` } });
    setConnections(res.data);
  };
  useEffect(() => { fetchConnections(); }, []);

  const socket = useSocket();
  // Listen for newMessage events from global socket
  useEffect(() => {
    if (!socket || !userId) return;
    const handler = (msg) => {
      if (selected && (msg.senderId === selected.user.id || (msg.senderId === userId && msg.receiverId === selected.user.id))) {
        setMessages(prev => [...prev, msg]);
      } else {
        const otherUser = msg.senderId === userId ? msg.receiverId : msg.senderId;
        setUnread(prev => ({ ...prev, [otherUser]: (prev[otherUser] || 0) + 1 }));
        setToast({ open: true, msg: `New message from ${msg.sender?.full_name || 'a friend'}` });
      }
    };
    socket.on('newMessage', handler);
    return () => { socket.off('newMessage', handler); };
  }, [socket, userId, selected]);

  useEffect(() => {
    if (!socket) return;
    socket.on('connectionAccepted', fetchConnections);
    return () => socket.off('connectionAccepted', fetchConnections);
  }, [socket]);

  const fetchMessages = async (userId) => {
    console.log('Fetching messages for selected user ID:', userId);
    setChatError('');
    try {
      const res = await axios.get(`http://localhost:5000/api/messages/${userId}`, { headers: { Authorization: `Bearer ${token}` } });
      console.log('API response for messages:', res.data);
      setMessages(res.data);
    } catch (err) {
      if (err.response && err.response.status === 403) {
        setMessages([]);
        setChatError('You can only view messages with your accepted connections.');
      } else {
        setMessages([]);
        setChatError('Failed to fetch messages.');
      }
    }
  };
  // Track last login time to show toast for new messages received while offline
  useEffect(() => {
    if (selected) {
      fetchMessages(selected.user.id);
      // Clear unread badge for this user
      setUnread(prev => ({ ...prev, [selected.user.id]: 0 }));
    }
  }, [selected]);

  // On mount, check for any unread messages via API and show a toast if found
  useEffect(() => {
    if (!userId) return;
    const checkUnread = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/connections/my', { headers: { Authorization: `Bearer ${token}` } });
        const connections = res.data;
        let foundNew = false;
        for (const conn of connections) {
          const msgRes = await axios.get(`http://localhost:5000/api/messages/${conn.user.id}`, { headers: { Authorization: `Bearer ${token}` } });
          const msgs = msgRes.data;
          if (msgs.length > 0) {
            const lastMsg = msgs[msgs.length - 1];
            // If the last message is not sent by me, and is newer than a stored timestamp, show toast
            if (lastMsg.senderId !== userId) {
              setUnread(prev => ({ ...prev, [conn.user.id]: (prev[conn.user.id] || 0) + 1 }));
              foundNew = true;
              setToast({ open: true, msg: `New message from ${conn.user.full_name}` });
            }
          }
        }
      } catch (err) {
        // Ignore errors
      }
    };
    checkUnread();
    // Only run on mount
    // eslint-disable-next-line
  }, [userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !selected) return;
    try {
      await axios.post('http://localhost:5000/api/messages', { receiverId: selected.user.id, content: input }, { headers: { Authorization: `Bearer ${token}` } });
      setInput('');
      // No need to fetchMessages here: real-time update will handle it
    } catch (err) {
      if (err.response && err.response.status === 403) {
        setChatError('You can only send messages to your accepted connections.');
      } else {
        setChatError('Failed to send message.');
      }
    }
  };

  return (
    <Box sx={{ display: 'flex', height: 500 }}>
      <Paper sx={{ width: 250, mr: 2, overflow: 'auto' }}>
        <Typography variant="h6" sx={{ p: 2 }}>Connections</Typography>
        <Divider />
        <List>
          {connections.length === 0 ? <ListItem><ListItemText primary="No connections" /></ListItem> : connections.map(conn => (
            <ListItem button selected={selected?.user.id === conn.user.id} onClick={() => setSelected(conn)} key={conn.id}>
              <Badge color="secondary" badgeContent={unread[conn.user.id] || 0} invisible={!unread[conn.user.id]} sx={{ mr: 1 }}>
                <ListItemText primary={conn.user.full_name} secondary={`${conn.user.school}, Grade ${conn.user.grade}`} />
              </Badge>
            </ListItem>
          ))}
        </List>
      </Paper>
      <Paper sx={{ flex: 1, p: 2, display: 'flex', flexDirection: 'column' }}>
        {selected ? (
          <>
            <Typography variant="h6">Chat with {selected.user.full_name}</Typography>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ flex: 1, overflowY: 'auto', mb: 2 }}>
              {chatError ? (
                <Typography color="error">{chatError}</Typography>
              ) : messages.length === 0 ? <Typography color="text.secondary">No messages yet.</Typography> : messages.map(msg => {
                const isMe = msg.senderId === userId;
                return (
                  <Box key={msg.id} sx={{ mb: 1, display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                    <Paper sx={{ display: 'inline-block', p: 1.5, bgcolor: isMe ? 'primary.light' : 'grey.100', color: isMe ? 'primary.contrastText' : 'text.primary', borderRadius: 2, minWidth: 100 }}>
                      <Typography variant="body2" sx={{ fontWeight: isMe ? 600 : 400 }}>{isMe ? 'You' : msg.sender?.full_name || selected.user.full_name}</Typography>
                      <Typography>{msg.content}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'right' }}>{new Date(msg.createdAt).toLocaleString()}</Typography>
                    </Paper>
                  </Box>
                );
              })}
              <div ref={messagesEndRef} />
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField value={input} onChange={e => setInput(e.target.value)} fullWidth size="small" placeholder="Type a message..." onKeyDown={e => { if (e.key === 'Enter') handleSend(); }} disabled={!!chatError} />
              <Button variant="contained" onClick={handleSend} disabled={!!chatError}>Send</Button>
            </Box>
          </>
        ) : <Typography color="text.secondary">Select a connection to start chatting.</Typography>}
      </Paper>
      <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert onClose={() => setToast({ ...toast, open: false })} severity="info" sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
