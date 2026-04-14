import React, { useState, useEffect } from 'react';
import { auth, db, signInWithGoogle } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { 
  Home, 
  CloudSun, 
  Sprout, 
  Camera, 
  TrendingUp, 
  Users, 
  Calendar as CalendarIcon, 
  Bell,
  User as UserIcon,
  LogOut,
  MapPin,
  Search,
  Plus,
  Heart,
  MessageCircle,
  Share2,
  Upload,
  ChevronRight,
  Droplets,
  Wind,
  Thermometer
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { UserProfile, Post, CropInfo, MarketPrice, WeatherData } from './types';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { detectPlantDisease } from './services/gemini';
import { getWeatherData } from './services/weather';

// --- Components ---

const BottomNav = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) => {
  const tabs = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'weather', icon: CloudSun, label: 'Weather' },
    { id: 'disease', icon: Camera, label: 'AI Detect' },
    { id: 'community', icon: Users, label: 'Community' },
    { id: 'profile', icon: UserIcon, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-emerald-100 px-2 py-3 flex justify-around items-center z-50">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={cn(
            "flex flex-col items-center gap-1 transition-colors",
            activeTab === tab.id ? "text-emerald-600" : "text-slate-400"
          )}
        >
          <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
          <span className="text-[10px] font-medium uppercase tracking-wider">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};

const Header = ({ title, onBack, onProfileClick }: { title: string, onBack?: () => void, onProfileClick?: () => void }) => (
  <header className="sticky top-0 bg-emerald-600 text-white px-4 py-4 flex items-center gap-4 z-40 shadow-md">
    {onBack && (
      <button onClick={onBack} className="p-1 hover:bg-emerald-500 rounded-full transition-colors">
        <ChevronRight className="rotate-180" size={24} />
      </button>
    )}
    <h1 className="text-xl font-bold tracking-tight flex-1">{title}</h1>
    <div className="flex gap-4">
      <button className="p-1 hover:bg-emerald-500 rounded-full transition-colors">
        <Bell size={22} />
      </button>
      {onProfileClick && (
        <button onClick={onProfileClick} className="p-1 hover:bg-emerald-500 rounded-full transition-colors">
          <UserIcon size={22} />
        </button>
      )}
    </div>
  </header>
);

// --- Screens ---

const HomeScreen = ({ userProfile, onNavigate }: { userProfile: UserProfile | null, onNavigate: (tab: string) => void }) => {
  const quickActions = [
    { id: 'crops', icon: Sprout, label: 'Crop Info', color: 'bg-green-100 text-green-700' },
    { id: 'market', icon: TrendingUp, label: 'Market Prices', color: 'bg-blue-100 text-blue-700' },
    { id: 'services', icon: MapPin, label: 'Nearby Services', color: 'bg-orange-100 text-orange-700' },
    { id: 'calendar', icon: CalendarIcon, label: 'Agri Calendar', color: 'bg-purple-100 text-purple-700' },
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <section>
        <h2 className="text-2xl font-bold text-slate-800">Hello, {userProfile?.name || 'Farmer'}!</h2>
        <p className="text-slate-500">Welcome back to your agri assistant.</p>
      </section>

      <div className="grid grid-cols-2 gap-4">
        {quickActions.map((action) => (
          <motion.button
            whileTap={{ scale: 0.95 }}
            key={action.id}
            onClick={() => onNavigate(action.id)}
            className={cn("p-4 rounded-2xl flex flex-col items-center gap-3 shadow-sm border border-slate-100", action.color)}
          >
            <action.icon size={32} />
            <span className="font-semibold text-sm">{action.label}</span>
          </motion.button>
        ))}
      </div>

      <section className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-emerald-800">Current Weather</h3>
          <CloudSun className="text-emerald-600" />
        </div>
        <div className="flex items-end gap-2">
          <span className="text-4xl font-bold text-emerald-900">28°C</span>
          <span className="text-emerald-700 mb-1 font-medium">Sunny • Village: {userProfile?.village || 'Unknown'}</span>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <TrendingUp size={18} className="text-emerald-600" />
          Top Market Prices
        </h3>
        <div className="space-y-2">
          {['Wheat', 'Cotton', 'Sugarcane'].map((crop) => (
            <div key={crop} className="bg-white p-3 rounded-xl border border-slate-100 flex justify-between items-center shadow-sm">
              <span className="font-medium text-slate-700">{crop}</span>
              <span className="font-bold text-emerald-600">₹2,450 / Quintal</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const WeatherScreen = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    getWeatherData(20.5937, 78.9629).then(setWeather); // India center as default
  }, []);

  if (!weather) return <div className="p-8 text-center">Loading weather...</div>;

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-6 rounded-3xl text-white shadow-lg">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-emerald-100 font-medium">Current Weather</p>
            <h2 className="text-5xl font-black mt-1">{weather.temp}°C</h2>
            <p className="text-xl font-semibold mt-2">{weather.condition}</p>
          </div>
          <CloudSun size={64} className="text-white/80" />
        </div>
        <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-white/20">
          <div className="flex items-center gap-2">
            <Droplets size={20} className="text-emerald-200" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-emerald-200">Humidity</p>
              <p className="font-bold">{weather.humidity}%</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wind size={20} className="text-emerald-200" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-emerald-200">Wind Speed</p>
              <p className="font-bold">{weather.windSpeed} km/h</p>
            </div>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <h3 className="font-bold text-slate-800">5-Day Forecast</h3>
        <div className="space-y-3">
          {weather.forecast.map((day, i) => (
            <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 flex justify-between items-center shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                  <CloudSun size={20} />
                </div>
                <div>
                  <p className="font-bold text-slate-800">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                  <p className="text-xs text-slate-500">{day.condition}</p>
                </div>
              </div>
              <span className="text-lg font-black text-emerald-600">{day.temp}°C</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const DiseaseDetectionScreen = () => {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async () => {
    if (!image) return;
    setLoading(true);
    try {
      const data = await detectPlantDisease(image);
      setResult(data);
    } catch (error) {
      alert("Error analyzing image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      <section className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-800">AI Disease Detection</h2>
        <p className="text-slate-500">Upload a photo of your crop to identify diseases and get remedies.</p>
      </section>

      <div className="aspect-square w-full bg-slate-100 rounded-3xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center overflow-hidden relative">
        {image ? (
          <img src={image} className="w-full h-full object-cover" alt="Crop" />
        ) : (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <Camera size={48} />
            <p className="font-medium">Take a photo or upload</p>
          </div>
        )}
        <input 
          type="file" 
          accept="image/*" 
          capture="environment"
          onChange={handleImageUpload}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
      </div>

      {image && !result && (
        <button 
          onClick={analyzeImage}
          disabled={loading}
          className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Analyze Image"}
        </button>
      )}

      {result && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-xl space-y-4"
        >
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Detection Result</h3>
              <h4 className="text-xl font-black text-slate-800">{result.disease}</h4>
            </div>
            <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">
              {Math.round(result.confidence * 100)}% Match
            </div>
          </div>
          
          <div className="space-y-2">
            <p className="text-sm text-slate-600 leading-relaxed">{result.description}</p>
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
              <p className="text-xs font-bold text-amber-800 uppercase mb-1">Recommended Remedy</p>
              <p className="text-sm text-amber-900 font-medium">{result.remedy}</p>
            </div>
          </div>

          <button 
            onClick={() => { setImage(null); setResult(null); }}
            className="w-full py-3 text-emerald-600 font-bold text-sm"
          >
            Scan Another Plant
          </button>
        </motion.div>
      )}
    </div>
  );
};

const MarketScreen = () => {
  const prices = [
    { id: '1', cropName: 'Wheat', price: 2450, unit: 'Quintal', mandi: 'Indore Mandi', updatedAt: '2024-04-13' },
    { id: '2', cropName: 'Cotton', price: 7200, unit: 'Quintal', mandi: 'Rajkot Mandi', updatedAt: '2024-04-13' },
    { id: '3', cropName: 'Sugarcane', price: 315, unit: 'Quintal', mandi: 'Meerut Mandi', updatedAt: '2024-04-13' },
    { id: '4', cropName: 'Soybean', price: 4800, unit: 'Quintal', mandi: 'Nagpur Mandi', updatedAt: '2024-04-13' },
    { id: '5', cropName: 'Mustard', price: 5400, unit: 'Quintal', mandi: 'Jaipur Mandi', updatedAt: '2024-04-13' },
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Market Prices</h2>
        <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">Live Updates</div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {prices.map((item, i) => (
          <div key={item.id} className={cn("p-4 flex justify-between items-center", i !== prices.length - 1 && "border-bottom border-slate-50")}>
            <div>
              <p className="font-bold text-slate-800">{item.cropName}</p>
              <p className="text-xs text-slate-400">{item.mandi}</p>
            </div>
            <div className="text-right">
              <p className="font-black text-emerald-600 text-lg">₹{item.price}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest">per {item.unit}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex gap-3">
        <TrendingUp className="text-blue-600 shrink-0" />
        <p className="text-sm text-blue-800 leading-relaxed">
          Prices are trending up for Wheat and Mustard due to high demand in international markets.
        </p>
      </div>
    </div>
  );
};

const CropsScreen = () => {
  const crops = [
    { id: '1', name: 'Wheat', season: 'Rabi (Winter)', water: 'Moderate', fertilizer: 'NPK 120:60:40', desc: 'Main cereal crop of North India.' },
    { id: '2', name: 'Cotton', season: 'Kharif (Monsoon)', water: 'High', fertilizer: 'NPK 100:50:50', desc: 'Major cash crop for textile industry.' },
    { id: '3', name: 'Rice', season: 'Kharif (Monsoon)', water: 'Very High', fertilizer: 'NPK 120:60:40', desc: 'Staple food crop requiring standing water.' },
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <h2 className="text-2xl font-bold text-slate-800">Crop Information</h2>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input 
          type="text" 
          placeholder="Search crops..." 
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-100 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div className="space-y-4">
        {crops.map((crop) => (
          <div key={crop.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">{crop.name}</h3>
              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">{crop.season}</span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">{crop.desc}</p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-slate-50 p-3 rounded-xl">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Water</p>
                <p className="text-sm font-bold text-slate-700">{crop.water}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Fertilizer</p>
                <p className="text-sm font-bold text-slate-700">{crop.fertilizer}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ServicesScreen = () => {
  const services = [
    { id: '1', name: 'Kisan Tractor Rentals', type: 'Equipment', distance: '2.4 km', rating: 4.8 },
    { id: '2', name: 'Green Seed Store', type: 'Seeds & Fertilizers', distance: '1.2 km', rating: 4.5 },
    { id: '3', name: 'Agri Cold Storage', type: 'Storage', distance: '5.8 km', rating: 4.2 },
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <h2 className="text-2xl font-bold text-slate-800">Nearby Services</h2>
      <div className="h-48 bg-slate-200 rounded-3xl flex items-center justify-center text-slate-400 relative overflow-hidden">
        <MapPin size={48} className="relative z-10" />
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.google.com/maps/vt/pb=!1m4!1m3!1i12!2i2345!3i1234!2m3!1e0!2sm!3i123456789!3m8!2sen!3sus!5e1105!12m4!1e68!2m2!1sset!2sRoadmap!4e0')] bg-cover"></div>
      </div>

      <div className="space-y-3">
        {services.map((service) => (
          <div key={service.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
            <div className="flex gap-4 items-center">
              <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
                <MapPin size={24} />
              </div>
              <div>
                <p className="font-bold text-slate-800">{service.name}</p>
                <p className="text-xs text-slate-500">{service.type} • {service.distance}</p>
              </div>
            </div>
            <ChevronRight className="text-slate-300" />
          </div>
        ))}
      </div>
    </div>
  );
};

const CalendarScreen = () => {
  const events = [
    { date: 'Apr 20', title: 'Start Wheat Harvesting', type: 'Harvest' },
    { date: 'May 05', title: 'Cotton Sowing Window Opens', type: 'Sowing' },
    { date: 'May 15', title: 'Apply First Fertilizer to Cotton', type: 'Maintenance' },
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <h2 className="text-2xl font-bold text-slate-800">Agri Calendar</h2>
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
        <div className="grid grid-cols-7 gap-2 text-center mb-4">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => <span key={d} className="text-[10px] font-bold text-slate-400">{d}</span>)}
          {Array.from({ length: 30 }).map((_, i) => (
            <span key={i} className={cn("text-xs p-2 rounded-lg", i + 1 === 14 ? "bg-emerald-600 text-white font-bold" : "text-slate-600")}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-slate-800">Upcoming Tasks</h3>
        {events.map((event, i) => (
          <div key={i} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <div className="w-0.5 h-full bg-slate-100"></div>
            </div>
            <div className="pb-6">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest">{event.date}</p>
              <p className="font-bold text-slate-800">{event.title}</p>
              <p className="text-xs text-slate-400">{event.type}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
const CommunityScreen = ({ userProfile }: { userProfile: UserProfile | null }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post)));
    });
    return unsubscribe;
  }, []);

  const handlePost = async () => {
    if (!newPost.trim() || !userProfile) return;
    await addDoc(collection(db, 'posts'), {
      authorUid: userProfile.uid,
      authorName: userProfile.name,
      content: newPost,
      likes: 0,
      createdAt: new Date().toISOString()
    });
    setNewPost('');
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
        <textarea 
          placeholder="Share something with other farmers..."
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          className="w-full p-3 bg-slate-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[100px]"
        />
        <div className="flex justify-between items-center">
          <button className="text-slate-400 hover:text-emerald-600 transition-colors">
            <Camera size={20} />
          </button>
          <button 
            onClick={handlePost}
            className="bg-emerald-600 text-white px-6 py-2 rounded-full font-bold text-sm shadow-md hover:bg-emerald-700 transition-colors"
          >
            Post
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {posts.map((post) => (
          <div key={post.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold">
                {post.authorName[0]}
              </div>
              <div>
                <p className="font-bold text-slate-800">{post.authorName}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                  {new Date(post.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="px-4 pb-4">
              <p className="text-slate-700 leading-relaxed">{post.content}</p>
            </div>
            <div className="px-4 py-3 border-t border-slate-50 flex gap-6">
              <button className="flex items-center gap-1.5 text-slate-400 hover:text-pink-500 transition-colors">
                <Heart size={18} />
                <span className="text-xs font-bold">{post.likes}</span>
              </button>
              <button className="flex items-center gap-1.5 text-slate-400 hover:text-emerald-500 transition-colors">
                <MessageCircle size={18} />
                <span className="text-xs font-bold">Reply</span>
              </button>
              <button className="flex items-center gap-1.5 text-slate-400 hover:text-blue-500 transition-colors ml-auto">
                <Share2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AuthScreen = () => {
  return (
    <div className="min-h-screen bg-emerald-600 flex flex-col items-center justify-center p-6 text-white">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-4 mb-12"
      >
        <div className="bg-white p-4 rounded-3xl inline-block shadow-xl">
          <Sprout size={64} className="text-emerald-600" />
        </div>
        <h1 className="text-4xl font-black tracking-tighter">AgriHelper</h1>
        <p className="text-emerald-100 font-medium">Empowering Farmers with AI & Data</p>
      </motion.div>

      <div className="w-full max-w-sm space-y-4">
        <button 
          onClick={() => signInWithGoogle()}
          className="w-full bg-white text-slate-800 font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-3 hover:bg-emerald-50 transition-colors"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          Continue with Google
        </button>
        <p className="text-center text-xs text-emerald-200 px-8">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('home');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          // Create default profile
          const newProfile: UserProfile = {
            uid: user.uid,
            name: user.displayName || 'Farmer',
            phoneNumber: user.phoneNumber || '',
            createdAt: new Date().toISOString(),
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        >
          <Sprout size={48} className="text-emerald-600" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'home': return <HomeScreen userProfile={profile} onNavigate={setActiveTab} />;
      case 'weather': return <WeatherScreen />;
      case 'disease': return <DiseaseDetectionScreen />;
      case 'community': return <CommunityScreen userProfile={profile} />;
      case 'market': return <MarketScreen />;
      case 'crops': return <CropsScreen />;
      case 'services': return <ServicesScreen />;
      case 'calendar': return <CalendarScreen />;
      case 'profile': return (
        <div className="p-4 space-y-6">
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
              <UserIcon size={48} />
            </div>
            <h2 className="text-2xl font-bold">{profile?.name}</h2>
            <p className="text-slate-500">{profile?.village || 'No village set'}</p>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="w-full flex items-center justify-center gap-2 p-4 text-red-600 font-bold bg-red-50 rounded-2xl"
          >
            <LogOut size={20} /> Sign Out
          </button>
        </div>
      );
      default: return <HomeScreen userProfile={profile} onNavigate={setActiveTab} />;
    }
  };

  const subScreens = ['market', 'crops', 'services', 'calendar'];
  const isSubScreen = subScreens.includes(activeTab);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-20">
      <Header 
        title={activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} 
        onBack={isSubScreen ? () => setActiveTab('home') : undefined}
      />
      <main className="max-w-md mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </main>
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}
