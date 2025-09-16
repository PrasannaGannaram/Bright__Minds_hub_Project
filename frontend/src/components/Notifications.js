import React, { useState, useEffect } from 'react';
import { Box, Tabs, Tab, Typography, Card, CardContent, Button, Badge } from '@mui/material';
import axios from 'axios';
import Messaging from './Messaging';

export default function Notifications() {
  const [tab, setTab] = useState(0);
  const [likesReceived, setLikesReceived] = useState([]);
  const [myLikes, setMyLikes] = useState([]);
  const [pending, setPending] = useState([]);
  const [eventNotifications, setEventNotifications] = useState([]);
  const token = localStorage.getItem('token');
  const [messagingOpen, setMessagingOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  const fetchEventNotifications = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEventNotifications(res.data.filter(n => n.type === 'event'));
    } catch (err) {
      setEventNotifications([]);
    }
  };

  const fetchLikesReceived = async () => {
    const res = await axios.get('http://localhost:5000/api/likes/received', { headers: { Authorization: `Bearer ${token}` } });
    setLikesReceived(res.data);
  };

  const handleClearNotifications = async () => {
    try {
      await axios.delete('http://localhost:5000/api/notifications/clear', { headers: { Authorization: `Bearer ${token}` } });
      setLikesReceived([]); // Instantly clear UI
      alert('All notifications cleared.');
    } catch (err) {
      alert('Failed to clear notifications.');
    }
  };
  const fetchMyLikes = async () => {
    const res = await axios.get('http://localhost:5000/api/likes/my', { headers: { Authorization: `Bearer ${token}` } });
    setMyLikes(res.data);
  };
  const fetchPending = async () => {
    const res = await axios.get('http://localhost:5000/api/connections/pending', { headers: { Authorization: `Bearer ${token}` } });
    setPending(res.data);
  };
  useEffect(() => { fetchLikesReceived(); fetchMyLikes(); fetchPending(); fetchEventNotifications(); }, []);

  // Mark all event notifications as read
  const markEventNotificationsAsRead = async () => {
    try {
      await axios.post('http://localhost:5000/api/notifications/mark-events-read', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchEventNotifications();
    } catch (err) {}
  };

  // Mark all likes as read
  const markLikesRead = async () => {
    try {
      await axios.post('http://localhost:5000/api/likes/mark-all-read', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchLikesReceived();
    } catch (err) {}
  };

  // Mark all pending connection requests as read
  const markPendingRead = async () => {
    try {
      await axios.post('http://localhost:5000/api/connections/mark-all-read', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchPending();
    } catch (err) {}
  };

  // Handle tab change and mark notifications as read per category
  const handleTabChange = (_, v) => {
    setTab(v);
    if (v === 0) markLikesRead();
    if (v === 2) markPendingRead();
    if (v === 3) markEventNotificationsAsRead();
  };

  const handleStartConversation = (userId) => {
    setSelectedUserId(userId);
    setMessagingOpen(true);
  };

  // Calculate unread count for likesReceived
  const unreadLikesCount = likesReceived.filter(like => !like.isRead).length;
  // Calculate unread count for pending requests
  const unreadPendingCount = pending.filter(req => !req.isRead).length;
  // Calculate unread count for event notifications
  const unreadEventCount = eventNotifications.filter(n => !n.isRead).length;

  return (
    <Box>
      <Tabs value={tab} onChange={handleTabChange} sx={{ mb: 2 }}>
        <Tab label={<Badge color="error" badgeContent={unreadLikesCount} invisible={unreadLikesCount === 0}>Likes Received</Badge>} />
        <Tab label="Posts I Liked" />
        <Tab label={<Badge color="error" badgeContent={unreadPendingCount} invisible={unreadPendingCount === 0}>Connection Requests</Badge>} />
        <Tab label={<Badge color="error" badgeContent={unreadEventCount} invisible={unreadEventCount === 0}>Event Notifications</Badge>} />
      </Tabs>
      {messagingOpen && (
        <Messaging key={selectedUserId} initialUserId={selectedUserId} onClose={() => setMessagingOpen(false)} />
      )}
      {tab === 0 && (
        <>
          <Typography variant="h6">Users who liked my posts</Typography>
          {likesReceived.length === 0 ? <Typography>No likes received yet.</Typography> : likesReceived.map(like => (
            <Card key={like.id} sx={{ mb: 1 }}>
              <CardContent>
                <Typography><b>{like.User?.full_name}</b> liked your post: "{like.Post?.content?.slice(0, 50)}"</Typography>
                <Typography variant="caption" color="text.secondary">{new Date(like.createdAt).toLocaleString()}</Typography>
              </CardContent>
            </Card>
          ))}
        </>
      )}
      {tab === 1 && (
        <>
          <Typography variant="h6">Posts I Liked</Typography>
          {myLikes.length === 0 ? <Typography>No likes yet.</Typography> : myLikes.map(like => (
            <Card key={like.id} sx={{ mb: 1 }}>
              <CardContent>
                <Typography>You liked: "{like.Post?.content?.slice(0, 50)}"</Typography>
                <Typography variant="caption" color="text.secondary">{new Date(like.createdAt).toLocaleString()}</Typography>
              </CardContent>
            </Card>
          ))}
        </>
      )}
      {tab === 2 && (
        <>
          <Typography variant="h6">Received Connection Requests</Typography>
          {pending.length === 0 ? <Typography>No pending requests.</Typography> : pending.map(req => (
            <Card key={req.id} sx={{ mb: 1 }}>
              <CardContent>
                <Typography>{req.requester.full_name} ({req.requester.school}, Grade {req.requester.grade})</Typography>
                <Typography variant="caption" color="text.secondary">Requested: {new Date(req.createdAt).toLocaleString()}</Typography>
              </CardContent>
            </Card>
          ))}
        </>
      )}
      {tab === 3 && (
        <>
          <Typography variant="h6">Event Notifications</Typography>
          {eventNotifications.length === 0 ? (
            <Typography>No event notifications yet.</Typography>
          ) : (
            eventNotifications.map(n => (
              <Card key={n.id} sx={{ mb: 2 }}>
                <CardContent>
                  <Typography>
                    New Event: {n.data?.title} on {n.data?.date ? new Date(n.data.date).toLocaleString() : ''}
                  </Typography>
                  <Typography variant="body2">Type: {n.data?.type}</Typography>
                </CardContent>
              </Card>
            ))
          )}
        </>
      )}
    </Box>
  );
}
