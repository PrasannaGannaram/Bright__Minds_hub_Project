import React, { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, Divider } from '@mui/material';
import axios from 'axios';

export default function Profile({ onLogout, onClose }) {

  const [user, setUser] = useState(null);
  const [profilePic, setProfilePic] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const token = localStorage.getItem('token');

  useEffect(() => {
    // Always fetch the latest profile info from backend
    async function fetchProfile() {
      try {
        const res = await axios.get('http://localhost:5000/api/user/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUser(res.data);
        setProfilePic(res.data.profilePic);
      } catch (err) {
        setUser(null);
      }
    }
    if (token) fetchProfile();
  }, [token]);

  const handleProfilePicChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('profilePic', file);
      await axios.post('http://localhost:5000/api/profile-pic', formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Fetch user profile from backend to get updated profilePic field
      const res = await axios.get('http://localhost:5000/api/user/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.data);
      setProfilePic(res.data.profilePic);
    } catch (err) {
      let msg = 'Failed to upload profile picture.';
      if (err.response && err.response.data && err.response.data.message) {
        msg += ' ' + err.response.data.message;
      }
      setUploadError(msg);
      console.error('Profile pic upload error:', err);
    }
    setUploading(false);
  };

  const handleUploadClick = () => {
    document.getElementById('profile-pic-input').click();
  };

  if (!user) return <Typography>Loading profile...</Typography>;

  return (
    <Box sx={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none' }}>
      <Card className="card" sx={{ borderRadius: 3, boxShadow: 6, p: 3, minWidth: 340, position: 'relative' }}>
        <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {profilePic ? (
            <img
              src={`http://localhost:5000${profilePic}`}
              alt="Profile"
              style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', marginBottom: 8 }}
            />
          ) : (
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user.full_name || 'User')}&background=90caf9&color=fff&rounded=true&size=80`}
              alt="Avatar"
              style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', marginBottom: 8 }}
            />
          )}
          <input
            id="profile-pic-input"
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleProfilePicChange}
          />
          <Button variant="contained" sx={{ mb: 1 }} onClick={handleUploadClick} disabled={uploading}>Upload Profile Picture</Button>
          {uploadError && <Typography color="error" variant="body2">{uploadError}</Typography>}
          <Typography sx={{ fontWeight: 700, fontSize: 18, mt: 1, mb: 1 }}>Name: {user.full_name}</Typography>
          <Typography><b>Grade:</b> {user.grade}</Typography>
          <Typography><b>School:</b> {user.school}</Typography>
          {user.email && <Typography><b>Email:</b> {user.email}</Typography>}
        </CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Button variant="outlined" sx={{ mr: 2 }} onClick={typeof onClose === 'function' ? onClose : undefined}>Cancel</Button>
          <Button variant="outlined" color="error" onClick={onLogout}>Logout</Button>
        </Box>
      </Card>
    </Box>
  );
}
