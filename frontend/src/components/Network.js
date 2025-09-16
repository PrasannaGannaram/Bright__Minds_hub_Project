import React, { useState, useEffect } from 'react';
import { Box, Tabs, Tab, Typography, Button, TextField, Card, CardContent, CardActions } from '@mui/material';
import axios from 'axios';

export default function Network() {
  const [tab, setTab] = useState(0);
  const [connections, setConnections] = useState([]);
  const [pending, setPending] = useState([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const token = localStorage.getItem('token');

  const fetchConnections = async () => {
    const res = await axios.get('http://localhost:5000/api/connections/my', { headers: { Authorization: `Bearer ${token}` } });
    setConnections(res.data);
  };
  const fetchPending = async () => {
    const res = await axios.get('http://localhost:5000/api/connections/pending', { headers: { Authorization: `Bearer ${token}` } });
    setPending(res.data);
  };
  useEffect(() => { fetchConnections(); fetchPending(); }, []);

  const handleAccept = async (id) => {
    await axios.post('http://localhost:5000/api/connections/accept', { id }, { headers: { Authorization: `Bearer ${token}` } });
    fetchConnections(); fetchPending();
  };
  const handleReject = async (id) => {
    await axios.post('http://localhost:5000/api/connections/reject', { id }, { headers: { Authorization: `Bearer ${token}` } });
    fetchConnections(); fetchPending();
  };
  const handleSearch = async () => {
    if (!search.trim()) return;
    const res = await axios.get(`http://localhost:5000/api/connections/search?q=${encodeURIComponent(search)}`, { headers: { Authorization: `Bearer ${token}` } });
    setResults(res.data);
  };
  const handleSendRequest = async (userId) => {
    await axios.post('http://localhost:5000/api/connections/request', { userId }, { headers: { Authorization: `Bearer ${token}` } });
    setResults([]);
    fetchPending();
  };

  return (
    <Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="My Connections" />
        <Tab label="Pending Requests" />
      </Tabs>
      {tab === 0 && (
        <>
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <TextField label="Search students" value={search} onChange={e => setSearch(e.target.value)} size="small" />
            <Button variant="outlined" onClick={handleSearch}>Search</Button>
          </Box>
          {results.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle1">Search Results</Typography>
              {results.map(user => (
                <Card key={user.id} sx={{ mb: 1 }}>
                  <CardContent>
                    <Typography>{user.full_name} ({user.school}, Grade {user.grade})</Typography>
                  </CardContent>
                  <CardActions>
                    <Button onClick={() => handleSendRequest(user.id)}>Connect</Button>
                  </CardActions>
                </Card>
              ))}
            </Box>
          )}
          <Typography variant="h6" sx={{ mt: 2 }}>My Connections</Typography>
          {connections.length === 0 ? <Typography>No connections yet.</Typography> : connections.map(conn => (
            <Card key={conn.id} sx={{ mb: 1 }}>
              <CardContent>
                <Typography>{conn.user.full_name} ({conn.user.school}, Grade {conn.user.grade})</Typography>
                <Typography variant="caption" color="text.secondary">Connected: {new Date(conn.updatedAt).toLocaleString()}</Typography>
              </CardContent>
            </Card>
          ))}
        </>
      )}
      {tab === 1 && (
        <>
          <Typography variant="h6">Pending Requests</Typography>
          {pending.length === 0 ? <Typography>No pending requests.</Typography> : pending.map(req => (
            <Card key={req.id} sx={{ mb: 1 }}>
              <CardContent>
                <Typography>{req.requester.full_name} ({req.requester.school}, Grade {req.requester.grade})</Typography>
                <Typography variant="caption" color="text.secondary">Requested: {new Date(req.createdAt).toLocaleString()}</Typography>
              </CardContent>
              <CardActions>
                <Button onClick={() => handleAccept(req.id)}>Accept</Button>
                <Button onClick={() => handleReject(req.id)} color="error">Reject</Button>
              </CardActions>
            </Card>
          ))}
        </>
      )}
    </Box>
  );
}
