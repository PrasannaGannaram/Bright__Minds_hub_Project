import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Button, Modal, TextField, MenuItem } from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import './Events.css';
import axios from 'axios';

function AddEventModal({ open, onClose, onEvent }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState('workshop');
  const [error, setError] = useState('');
  const handleSubmit = async () => {
    if (!title || !description || !date || !organizer || !location || !type) {
      setError('All fields are required.');
      return;
    }
    try {
      await onEvent({ title, description, date, organizer, location, type });
      setTitle(''); setDescription(''); setDate(''); setOrganizer(''); setType('workshop'); setError('');
      onClose();
    } catch (err) {
      // Show backend error if available
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to add event. Please check your input.');
      }
    }
  };
  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={{ p: 4, bgcolor: 'background.paper', borderRadius: 2, boxShadow: 3, width: 400, mx: 'auto', mt: 10 }}>
        <Typography variant="h6" gutterBottom>Add Event</Typography>
        <TextField label="Title" value={title} onChange={e => setTitle(e.target.value)} fullWidth sx={{ mb: 2 }} />
        <TextField label="Description" value={description} onChange={e => setDescription(e.target.value)} fullWidth multiline rows={2} sx={{ mb: 2 }} />
        <TextField label="Date & Time" type="datetime-local" InputLabelProps={{ shrink: true }} value={date} onChange={e => setDate(e.target.value)} fullWidth sx={{ mb: 2 }} />
        <TextField label="Organizer" value={organizer} onChange={e => setOrganizer(e.target.value)} fullWidth sx={{ mb: 2 }} />
        <TextField label="Location" value={location} onChange={e => setLocation(e.target.value)} fullWidth sx={{ mb: 2 }} />
        <TextField label="Type" select value={type} onChange={e => setType(e.target.value)} fullWidth sx={{ mb: 2 }}>
          <MenuItem value="workshop">Workshop</MenuItem>
          <MenuItem value="seminar">Seminar</MenuItem>
          <MenuItem value="competition">Competition</MenuItem>
        </TextField>
        {error && <Typography color="error">{error}</Typography>}
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Add</Button>
        </Box>
      </Box>
    </Modal>
  );
}

export default function Events() {
  const [events, setEvents] = useState([]);
  const [aiEvents, setAiEvents] = useState([]);
  const [loadingAiEvents, setLoadingAiEvents] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [interest, setInterest] = useState('all');

  const fetchAiEvents = async () => {
    setLoadingAiEvents(true);
    setAiError(null);
    try {
      const res = await axios.get('http://localhost:5000/api/events/ai-student-events');
      setAiEvents(res.data.events || []);
    } catch (err) {
      setAiError('Failed to fetch AI events.');
    } finally {
      setLoadingAiEvents(false);
    }
  };

  // Filter out events missing required fields
  const validEvents = events.filter(event =>
    event.title && event.description && event.date && event.organizer && event.location && event.type
  );

  // Robustly remove National Science Day 2025 on Feb 28, 2025
  const filteredEvents = validEvents.filter(event => {
    const isScienceDay =
      event.title &&
      event.title.trim().toLowerCase() === 'national science day 2025';

    let isTargetDate = false;
    if (event.date) {
      // Try to match YYYY-MM-DD directly
      isTargetDate = event.date.startsWith('2025-02-28');
      // Try to match with Date parsing (local and UTC)
      const d = new Date(event.date);
      if (!isNaN(d.getTime())) {
        const yyyy = d.getUTCFullYear();
        const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(d.getUTCDate()).padStart(2, '0');
        if (`${yyyy}-${mm}-${dd}` === '2025-02-28') isTargetDate = true;
      }
    }

    if (isScienceDay && isTargetDate) {
      return false;
    }
    const eventDate = new Date(event.date);
    if (isNaN(eventDate.getTime())) return false; // skip invalid dates
    return true;
  });

  // Sort events: soonest date first, then Hyderabad/India priority
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const dateA = a.date ? new Date(a.date) : new Date(8640000000000000); // far future if missing
    const dateB = b.date ? new Date(b.date) : new Date(8640000000000000);
    if (dateA.getTime() !== dateB.getTime()) {
      return dateA - dateB;
    }
    const getPriority = (event) => {
      if (!event.location) return 3;
      const loc = event.location.toLowerCase();
      if (loc.includes('hyderabad')) return 0;
      if (loc.includes('india')) return 1;
      return 2;
    };
    return getPriority(a) - getPriority(b);
  });

  // Add filter function for interest
  const filteredByInterest = sortedEvents.filter(event => {
    if (interest === 'all') return true;
    if (!event.category && !event.interest) return false;
    const field = (event.category || event.interest || '').toLowerCase();
    if (interest === 'science') return field.includes('science');
    return field === interest;
  });

  const [addOpen, setAddOpen] = useState(false);
  const token = localStorage.getItem('token');

  const fetchEvents = async () => {
    const res = await axios.get('http://localhost:5000/api/events', { headers: { Authorization: `Bearer ${token}` } });
    setEvents(res.data);
  };

  useEffect(() => {
    fetchEvents(); // Always fetch from backend
  }, []);

  // Debug: Log events fetched from backend
  useEffect(() => {
    console.log('Fetched events from backend:', events);
  }, [events]);

  // --- Optimistic UI update for adding events ---
  const handleAddEvent = async (data) => {
    // Optimistically update local state
    setEvents(prev => [...prev, data]);
    try {
      await axios.post('http://localhost:5000/api/events', data, { headers: { Authorization: `Bearer ${token}` } });
      fetchEvents(); // Refresh from backend to ensure consistency
    } catch (err) {
      fetchEvents(); // fallback in case of error
    }
  };

  // Handler to delete the first upcoming event
  const handleDeleteFirstEvent = async () => {
    try {
      await axios.delete('http://localhost:5000/api/events/first', {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchEvents();
    } catch (err) {
      alert('Failed to delete the first event.');
    }
  };

  return (
    <Box>
      {/* Interest Filter Dropdown */}
      <TextField
        select
        label="Filter by Interest"
        value={interest}
        onChange={e => setInterest(e.target.value)}
        sx={{ mb: 2, minWidth: 200 }}
      >
        <MenuItem value="all">All</MenuItem>
        <MenuItem value="arts">Arts</MenuItem>
        <MenuItem value="sports">Sports</MenuItem>
        <MenuItem value="music">Music</MenuItem>
        <MenuItem value="science">Science Fair Projects</MenuItem>
      </TextField>
      <Button variant="contained" sx={{ mb: 2, ml: 2 }} onClick={() => setAddOpen(true)}>
        Add Event
      </Button>
      {filteredByInterest.map((event, idx) => (
        <Card key={event.id || event.title} sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6">{event.title}</Typography>
            <Typography color="text.secondary">{event.type.charAt(0).toUpperCase() + event.type.slice(1)}</Typography>
            <div className="event-meta">
              <span className="event-date"><CalendarTodayIcon fontSize="small"/> {event.date ? new Date(event.date).toLocaleDateString() : 'N/A'}</span>
              <span className="event-location"><LocationOnIcon fontSize="small"/> {event.location || 'N/A'}</span>
            </div>
            <Typography sx={{ mt: 1 }}>{event.description}</Typography>
            <Typography variant="caption" color="text.secondary">Organizer: {event.organizer}</Typography>
            <Button
              variant="outlined"
              size="small"
              sx={{ mt: 1, mr: 1 }}
              onClick={() => window.open(event.url || `https://www.google.com/search?q=${encodeURIComponent(event.title + ' ' + (event.location || ''))}`, '_blank')}
            >
              View Details
            </Button>
            <Button
              variant="outlined"
              color="error"
              size="small"
              sx={{ mt: 1 }}
              onClick={async () => {
                if (!event.id) { alert('Cannot delete event: missing id'); return; }
                try {
                  await axios.delete(`http://localhost:5000/api/events/${event.id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                  });
                  fetchEvents();
                } catch (err) {
                  alert('Failed to delete event.');
                }
              }}
            >
              Delete
            </Button>
          </CardContent>
        </Card>
      ))}
      {/* External/Featured Events Section */}
      {interest !== 'all' && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>Featured External Events</Typography>
          {interest === 'arts' && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {/* Kala Utsav Competitions 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Kala Utsav Competitions 2025</Typography>
                  <Typography color="text.secondary">National-level Arts Competition for Students (IX-XII)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Categories: Music, Dance, Theatre, Visual Arts (Drawing, Painting, Sculpture, Craft). Prizes up to ₹1,25,000 at national level.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://teachersbadi.in/district-state-national-level-kala-utsav-programme-themes-art-areas-eligibility/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National Youth Art Festival 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Youth Art Festival 2025</Typography>
                  <Typography color="text.secondary">Pan-India Art Festival for School Students</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Showcasing student talent in painting, sculpture, and digital arts. Workshops, exhibitions, and competitions.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.google.com/search?q=National+Youth+Art+Festival+2025', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* India School Art Olympiad 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">India School Art Olympiad 2025</Typography>
                  <Typography color="text.secondary">National Online Art Olympiad</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Nationwide online olympiad for school students in drawing, painting, and sketching. Attractive prizes and certificates.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.google.com/search?q=India+School+Art+Olympiad+2025', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* All India Inter-School Painting Competition 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">All India Inter-School Painting Competition 2025</Typography>
                  <Typography color="text.secondary">Hosted by Ministry of Culture</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Painting competition for students of classes 6–12. Theme-based and open to all schools in India.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://indiaculture.gov.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National Children's Theatre Festival 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Children's Theatre Festival 2025</Typography>
                  <Typography color="text.secondary">Delhi, December 2025</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Theatre festival for school children. Drama, skits, and creative performances. Workshops by renowned artists.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.nsd.gov.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National Sculpture & Craft Expo 2026 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Sculpture & Craft Expo 2026</Typography>
                  <Typography color="text.secondary">Bangalore, March 2026</Typography>
                  <Typography sx={{ mt: 1 }}>
                    National-level expo for sculpture, pottery, and crafts. Open to students and young artists.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.google.com/search?q=National+Sculpture+and+Craft+Expo+2026', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* Inter-School Dance Championship 2026 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Inter-School Dance Championship 2026</Typography>
                  <Typography color="text.secondary">Mumbai, July 2026</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Dance competition for solo and group performances. Classical, folk, and contemporary dance forms.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.google.com/search?q=Inter-School+Dance+Championship+2026', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National Digital Art Challenge 2026 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Digital Art Challenge 2026</Typography>
                  <Typography color="text.secondary">Online, August 2026</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Digital art competition for school and college students. Animation, illustration, and digital painting.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.google.com/search?q=National+Digital+Art+Challenge+2026', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* Young India Creative Writing Fest 2026 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Young India Creative Writing Fest 2026</Typography>
                  <Typography color="text.secondary">Online, November 2026</Typography>
                  <Typography sx={{ mt: 1 }}>
                    National-level creative writing competition for poetry, essays, and short stories. Open to all school students.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.google.com/search?q=Young+India+Creative+Writing+Fest+2026', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
            </Box>
          )}
          {interest === 'music' && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {/* Kala Utsav Competitions 2025 (Music) */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Kala Utsav Competitions 2025 (Music)</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    National-level music competitions for students (IX-XII). Categories: Vocal, Instrumental (Classical & Folk).
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://teachersbadi.in/district-state-national-level-kala-utsav-programme-themes-art-areas-eligibility/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* IndianRaga Monthly Competitions 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">IndianRaga Monthly Competitions 2025</Typography>
                  <Typography color="text.secondary">Monthly, All Year</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Ongoing online music & dance contests for all ages and skill levels. New theme every month.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://indianraga.com/competitions/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* Soothing Flute Music Competition 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Soothing Flute Music Competition 2025</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Online flute music competition for school students. Check Noticebard for updates.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://school.noticebard.com/general/35-competition-for-school-students/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* Conbrio National Piano, Voice & Violin Competition 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Conbrio National Piano, Voice & Violin Competition 2025</Typography>
                  <Typography color="text.secondary">NCPA Mumbai, July 24–27, 2025</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Prestigious national competition for piano, voice, and violin/viola.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.conbrio.in/competition-details', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* All India Radio Classical Music Competition 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">All India Radio Classical Music Competition 2025</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Prestigious classical music contest for young musicians in India.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://prasarbharati.gov.in/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* SPIC MACAY National Competitions 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">SPIC MACAY National Competitions 2025</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Indian classical music and dance competitions for students.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://spicmacay.org/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* Swaranjali National Singing Competition 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Swaranjali National Singing Competition 2025</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    National-level singing contest for school and college students.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.swaranjali.org/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* Youth Music Festival 2025 (YMFA) */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Youth Music Festival 2025 (YMFA)</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Inter-school and college music festival with band, solo, and instrumental categories.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.ymfa.in/', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
              {/* Knowafest College Music Fests 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Knowafest College Music Fests 2025</Typography>
                  <Typography color="text.secondary">2025–2026 (Multiple Dates)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Explore college fests with music competitions (band, solo, instrumental, etc.) across India.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.knowafest.com/explore/competitions/Music', '_blank')}>Learn More</Button>
                </CardContent>
              </Card>
            </Box>
          )}
          {interest === 'science' && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {/* National Children's Science Congress */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Children's Science Congress 2025</Typography>
                  <Typography color="text.secondary">December 2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Science project presentations and competitions for students aged 10–17.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://ncsc-india.in/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* CBSE Science Exhibition */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">CBSE Science Exhibition 2025</Typography>
                  <Typography color="text.secondary">Jan–Mar 2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Science model and project exhibition for CBSE school students.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://www.cbse.gov.in/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* NTSE */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Talent Search Examination (NTSE) 2025</Typography>
                  <Typography color="text.secondary">Nov 2025 (Stage 1, TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Prestigious scholarship exam for Class 10 students.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://ncert.nic.in/national-talent-examination.php', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* Indian National Olympiad Exams */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Indian National Olympiad Exams 2025 (Jr. Science, Maths, Astronomy, etc.)</Typography>
                  <Typography color="text.secondary">Jan–Mar 2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Science and math olympiads for school students (various age groups).
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://olympiads.hbcse.tifr.res.in/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* Spell Bee India */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Spell Bee India 2025</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    National English spelling competition for students up to Class 12.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://www.spellbeeacademy.com/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* SOF Olympiads */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">SOF Olympiads 2025 (Science, Maths, English, GK, etc.)</Typography>
                  <Typography color="text.secondary">Nov 2025 – Feb 2026 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Olympiad exams for school students in science, maths, English, and GK.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://sofworld.org/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* Green Olympiad */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Green Olympiad 2025</Typography>
                  <Typography color="text.secondary">Aug–Oct 2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Environment quiz for students of Classes 4–10.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://www.teriin.org/olympiad/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* Vidyarthi Vigyan Manthan */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Vidyarthi Vigyan Manthan (VVM) 2025</Typography>
                  <Typography color="text.secondary">Nov–Dec 2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Largest science talent search for Classes 6–11 in India.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://www.vvm.org.in/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
              {/* Inspire Awards – MANAK */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Inspire Awards – MANAK 2025</Typography>
                  <Typography color="text.secondary">2025 (TBA)</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Innovation award for students of Classes 6–10 to promote creative thinking.
                  </Typography>
                  <Button
                    variant="contained"
                    color="primary"
                    sx={{ mt: 2 }}
                    onClick={() => window.open('https://www.inspireawards-dst.gov.in/', '_blank')}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
            </Box>
          )}
          {interest === 'sports' && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {/* Khelo India Youth Games */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Khelo India Youth Games</Typography>
                  <Typography color="text.secondary">National Sports Event for School Students</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Multi-sport event for school students across India. Compete in athletics, team sports, and more. Organized by the Ministry of Youth Affairs and Sports.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://kheloindia.gov.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National School Games 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National School Games 2025</Typography>
                  <Typography color="text.secondary">Pan-India Multi-Sport Event</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Annual inter-school sports competition featuring athletics, football, hockey, basketball, and more. Organized by SGFI.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://sgfi.org/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* CBSE Inter-School Sports Meet 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">CBSE Inter-School Sports Meet 2025</Typography>
                  <Typography color="text.secondary">CBSE Schools Nationwide</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Sports meet for CBSE-affiliated schools. Includes athletics, swimming, team games, and more. For students of all age groups.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.cbse.gov.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* Fit India School Week 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Fit India School Week 2025</Typography>
                  <Typography color="text.secondary">Nationwide Fitness Initiative</Typography>
                  <Typography sx={{ mt: 1 }}>
                    A week-long celebration to promote fitness and sports in schools. Includes yoga, athletics, and fun games for all students.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://fitindia.gov.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* Subroto Cup International Football Tournament 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">Subroto Cup International Football Tournament 2025</Typography>
                  <Typography color="text.secondary">Delhi, September 2025</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Prestigious inter-school football tournament for boys and girls. Teams from across India and abroad participate.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.subrotocup.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* SGFI National Athletics Championship 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">SGFI National Athletics Championship 2025</Typography>
                  <Typography color="text.secondary">Hosted by SGFI</Typography>
                  <Typography sx={{ mt: 1 }}>
                    National-level athletics meet for school students. Track and field events, relays, and more. Age groups: U14, U17, U19.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://sgfi.org/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National Junior Basketball Championship 2025 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National Junior Basketball Championship 2025</Typography>
                  <Typography color="text.secondary">Venue: TBA</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Inter-school basketball tournament for junior boys and girls. Organized by Basketball Federation of India.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.bfi.in/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* All India Inter-School Cricket Tournament 2026 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">All India Inter-School Cricket Tournament 2026</Typography>
                  <Typography color="text.secondary">April–May 2026</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Cricket tournament for school teams from all over India. Knockout and league stages. Age groups: U14, U17.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.bcci.tv/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
              {/* National School Badminton Championship 2026 */}
              <Card sx={{ width: 340, mb: 2 }}>
                <CardContent>
                  <Typography variant="h6">National School Badminton Championship 2026</Typography>
                  <Typography color="text.secondary">Venue: TBA</Typography>
                  <Typography sx={{ mt: 1 }}>
                    Badminton championship for school students from across India. Singles, doubles, and team events.
                  </Typography>
                  <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={() => window.open('https://www.badmintonindia.org/', '_blank')}>LEARN MORE</Button>
                </CardContent>
              </Card>
            </Box>
          )}
        </Box>
      )}
      {loadingAiEvents && <Typography>Loading events...</Typography>}
      {aiError && <Typography color="error">{aiError}</Typography>}
      {aiEvents.length > 0 && aiEvents.map(event => (
        <Card key={event.url} sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6">{event.title}</Typography>
            <Typography color="text.secondary">{event.displayUrl || ''}</Typography>
            <Typography sx={{ mt: 1 }}>{event.description}</Typography>
            <Button
              variant="contained"
              color="primary"
              sx={{ mt: 2 }}
              component="a"
              href={event.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              LEARN MORE
            </Button>
          </CardContent>
        </Card>
      ))}
      <AddEventModal open={addOpen} onClose={() => setAddOpen(false)} onEvent={handleAddEvent} />
    </Box>
  );
}
