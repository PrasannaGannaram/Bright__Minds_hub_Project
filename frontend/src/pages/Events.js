import React from 'react';
import { Card, CardContent, Typography, Box, Grid, Container } from '@mui/material';

const upcomingEvents = [
  {
    title: "National Children's Science Congress 2025",
    date: "December 2025 (TBA)",
    description: "Science project presentations and competitions for students aged 10–17.",
    url: "http://ncsc-india.in/"
  },
  {
    title: "CBSE Science Exhibition 2025",
    date: "Jan–Mar 2025 (TBA)",
    description: "Science model and project exhibition for CBSE school students.",
    url: "https://www.cbse.gov.in/"
  },
  {
    title: "National Talent Search Examination (NTSE) 2025",
    date: "Nov 2025 (Stage 1, TBA)",
    description: "Prestigious scholarship exam for Class 10 students.",
    url: "https://ncert.nic.in/national-talent-examination.php"
  },
  {
    title: "Indian National Olympiad Exams 2025 (Jr. Science, Maths, Astronomy, etc.)",
    date: "Jan–Mar 2025 (TBA)",
    description: "Science and math olympiads for school students (various age groups).",
    url: "https://olympiads.hbcse.tifr.res.in/"
  },
  {
    title: "Spell Bee India 2025",
    date: "2025 (TBA)",
    description: "National English spelling competition for students up to Class 12.",
    url: "https://www.spellbeeacademy.com/"
  },
  {
    title: "SOF Olympiads 2025 (Science, Maths, English, GK, etc.)",
    date: "Nov 2025 – Feb 2026 (TBA)",
    description: "Olympiad exams for school students in science, maths, English, and GK.",
    url: "https://www.sofworld.org/"
  },
  {
    title: "Green Olympiad 2025",
    date: "Aug–Oct 2025 (TBA)",
    description: "Environment quiz for students of Classes 4–10.",
    url: "https://www.teriin.org/olympiad"
  },
  {
    title: "Vidyarthi Vigyan Manthan (VVM) 2025",
    date: "Nov–Dec 2025 (TBA)",
    description: "Largest science talent search for Classes 6–11 in India.",
    url: "https://www.vvm.org.in/"
  },
  {
    title: "Inspire Awards – MANAK 2025",
    date: "2025 (TBA)",
    description: "Innovation award for students of Classes 6–10 to promote creative thinking.",
    url: "https://www.online-inspire.gov.in/"
  }
];

export default function Events() {
  return (
    <Box sx={{ background: 'none', minHeight: '100vh', py: 5 }}>
      <Container maxWidth="md">
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#1976d2', mb: 4, textAlign: 'center' }}>
          Upcoming Events
        </Typography>
        <Grid container spacing={4}>
          {upcomingEvents.map((event, idx) => (
            <Grid item xs={12} sm={6} key={idx}>
              <Card className="card" sx={{ borderRadius: 3, boxShadow: 4, height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>{event.title}</Typography>
                  <Typography variant="subtitle2" color="text.secondary">{event.date}</Typography>
                  <Typography variant="body1" sx={{ my: 1 }}>{event.description}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
