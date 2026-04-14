export interface UserProfile {
  uid: string;
  name: string;
  village?: string;
  cropType?: string;
  phoneNumber: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorUid: string;
  authorName: string;
  content: string;
  imageUrl?: string;
  likes: number;
  createdAt: string;
}

export interface CropInfo {
  id: string;
  name: string;
  season: string;
  waterRequirement: string;
  fertilizerGuide: string;
  description: string;
  imageUrl: string;
}

export interface MarketPrice {
  id: string;
  cropName: string;
  price: number;
  unit: string;
  mandi: string;
  updatedAt: string;
}

export interface WeatherData {
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  forecast: Array<{
    date: string;
    temp: number;
    condition: string;
  }>;
}
