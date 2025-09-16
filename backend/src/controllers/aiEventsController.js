import axios from 'axios';

// NOTE: Set your API key in the .env file as BING_SEARCH_API_KEY or GOOGLE_SEARCH_API_KEY
const BING_API_KEY = process.env.BING_SEARCH_API_KEY;
const BING_ENDPOINT = 'https://api.bing.microsoft.com/v7.0/search';

export const fetchStudentEvents = async (req, res) => {
  try {
    const query = 'upcoming student events in India 2025 for 1st to 12th standard students';
    const response = await axios.get(BING_ENDPOINT, {
      params: { q: query, count: 15 },
      headers: { 'Ocp-Apim-Subscription-Key': BING_API_KEY },
    });
    // Extract events from search results
    const events = (response.data.webPages?.value || []).map(item => ({
      title: item.name,
      description: item.snippet,
      url: item.url,
      displayUrl: item.displayUrl,
    }));
    res.json({ events });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch events', error: err.message });
  }
};
