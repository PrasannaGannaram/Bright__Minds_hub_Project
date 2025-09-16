import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Typography, Box, Tabs, Tab } from '@mui/material';
import axios from 'axios';

const initialRegister = { name: '', grade: '', school: '', email: '', password: '' };
const initialLogin = { email: '', password: '' };

export default function AuthModal({ open, onClose, onAuthSuccess }) {
  const [registerData, setRegisterData] = useState(initialRegister);
  const [loginData, setLoginData] = useState(initialLogin);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleChange = (e, form, setForm) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleRegister = async () => {
    setLoading(true);
    setError('');
    setShowLogin(false);
    try {
      const res = await axios.post('http://localhost:5000/api/auth/register', {
        ...registerData,
        email: registerData.email ? registerData.email : null,
        full_name: registerData.name
      });
      localStorage.setItem('token', res.data.token);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onAuthSuccess(res.data.user);
        onClose();
      }, 1200);
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      // If email exists, prompt login
      if (msg.toLowerCase().includes('email already registered') || msg.toLowerCase().includes('already exists')) {
        setShowLogin(true);
        setLoginData({ email: registerData.email, password: '' });
        setError('This email is already registered. Please enter your password to sign in.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    setLoginError('');
    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', loginData);
      localStorage.setItem('token', res.data.token);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onAuthSuccess(res.data.user);
        onClose();
      }, 1200);
    } catch (err) {
      setLoginError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{showLogin ? 'Sign In' : 'Register'}</DialogTitle>
      <DialogContent>
        {!showLogin ? (
          <Box component="form" sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Name" name="name" value={registerData.name} onChange={e => handleChange(e, registerData, setRegisterData)} fullWidth required autoFocus />
            <TextField
              select
              name="grade"
              value={registerData.grade}
              onChange={e => handleChange(e, registerData, setRegisterData)}
              fullWidth
              required
              SelectProps={{ native: true }}
              variant="outlined"
              InputLabelProps={{ shrink: false }}
            >
              <option value="">Select grade</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={`${i + 1}`}>{`${i + 1} Standard`}</option>
              ))}
            </TextField>
            <TextField label="School" name="school" value={registerData.school} onChange={e => handleChange(e, registerData, setRegisterData)} fullWidth required />
            <TextField label="Email (optional)" name="email" value={registerData.email} onChange={e => handleChange(e, registerData, setRegisterData)} fullWidth />
            <TextField label="Password" name="password" type="password" value={registerData.password} onChange={e => handleChange(e, registerData, setRegisterData)} fullWidth required />
            <TextField label="Confirm Password" name="confirmPassword" type="password" value={registerData.confirmPassword || ''} onChange={e => handleChange(e, registerData, setRegisterData)} fullWidth required />
            {/* Password requirements feedback */}
            {(() => {
              const password = registerData.password || '';
              const errors = [];
              if (!password.match(/[A-Z]/)) errors.push('an uppercase letter');
              if (!password.match(/[a-z]/)) errors.push('a lowercase letter');
              if (!password.match(/[0-9]/)) errors.push('a digit');
              if (!password.match(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/)) errors.push('a special character');
              if (password.length < 8) errors.push('at least 8 characters');
              return errors.length > 0 && password.length > 0 ? (
                <Typography color="error" variant="body2">
                  Password must contain: {errors.join(', ')}.
                </Typography>
              ) : null;
            })()}
            {error && <Typography color="error">{error}</Typography>}
            {success && <Typography color="success.main">Successfully registered!</Typography>}
          </Box>
        ) : (
          <Box component="form" sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Email" name="email" value={loginData.email} onChange={e => handleChange(e, loginData, setLoginData)} fullWidth required autoFocus />
            <TextField label="Password" name="password" type="password" value={loginData.password} onChange={e => handleChange(e, loginData, setLoginData)} fullWidth required />
            {error && <Typography color="error">{error}</Typography>}
            {loginError && <Typography color="error">{loginError}</Typography>}
            {success && <Typography color="success.main">Successfully signed in!</Typography>}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>Cancel</Button>
        {!showLogin ? (
          <Button onClick={handleRegister} disabled={loading} variant="contained">
            {loading ? 'Please wait...' : 'Register'}
          </Button>
        ) : (
          <Button onClick={handleLogin} disabled={loading} variant="contained">
            {loading ? 'Please wait...' : 'Sign In'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
