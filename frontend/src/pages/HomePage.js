import React, { useState } from 'react';
import { Button, Container, Typography, Box } from '@mui/material';
import AuthModal from '../components/AuthModal';

import { useNavigate } from 'react-router-dom';


export default function HomePage() {
  const [authOpen, setAuthOpen] = useState(false);
  const navigate = useNavigate();

  const handleAuthSuccess = (user) => {
    // Registration successful! Redirecting to dashboard (or navbar).
    // If you want to display a navbar, add it to your Dashboard component or here.
    navigate('/dashboard');
  };


  return (
    <>
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none' }}>
        <Container maxWidth="sm" sx={{
          bgcolor: 'white',
          borderRadius: 4,
          boxShadow: 8,
          py: 8,
          px: { xs: 2, sm: 6 },
          textAlign: 'center',
        }}>
          <Typography variant="h2" gutterBottom sx={{ fontWeight: 800, color: '#1976d2', mb: 2, letterSpacing: 1 }}>
            Bright Minds Hub
          </Typography>
          <Typography variant="h6" color="text.secondary" gutterBottom sx={{ mb: 4 }}>
            Connect with peers, join events, share your journey, and engage with your school community.<br/>
            <span style={{ color: '#1976d2', fontWeight: 600 }}>All in one place.</span>
          </Typography>


          <Box mt={4}>
            <Button variant="contained" color="primary" size="large" sx={{ px: 6, py: 1.5, fontSize: '1.1rem', borderRadius: 2, boxShadow: 3 }} onClick={() => setAuthOpen(true)}>
              Sign In
            </Button>
          </Box>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthSuccess={handleAuthSuccess} />
        </Container>
      </Box>
      
    </>
  );
}
