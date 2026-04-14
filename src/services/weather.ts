import axios from 'axios';

// Note: In a real app, you'd use a real API key. 
// For this demo, we'll use mock data if the key is missing.
const API_KEY = (import.meta as any).env.VITE_OPENWEATHER_API_KEY;

export async function getWeatherData(lat: number, lon: number) {
  if (!API_KEY) {
    // Return mock data for demo purposes
    return {
      temp: 28,
      condition: "Sunny",
      humidity: 45,
      windSpeed: 12,
      forecast: [
        { date: "2024-04-15", temp: 29, condition: "Clear" },
        { date: "2024-04-16", temp: 30, condition: "Partly Cloudy" },
        { date: "2024-04-17", temp: 27, condition: "Rain" },
        { date: "2024-04-18", temp: 26, condition: "Cloudy" },
        { date: "2024-04-19", temp: 28, condition: "Sunny" },
      ]
    };
  }

  const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
  // Transform response...
  return response.data;
}
