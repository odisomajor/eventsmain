import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { Search, MapPin, Calendar } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { AdBanner } from '../components/AdBanner';
import { supabase } from '../lib/supabase';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

interface City {
  id: string;
  name_en: string;
  name_ja: string;
}

interface Event {
  id: string;
  title: string;
  start_date: string;
  city: {
    name_en: string;
    name_ja: string;
  };
  event_images: {
    image_url: string;
  }[];
}

export const Home: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [cities, setCities] = useState<City[]>([]);
  const [featuredEvents, setFeaturedEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch Cities
        const { data: citiesData } = await supabase
          .from('cities')
          .select('id, name_en, name_ja')
          .order('name_en');
        
        if (citiesData) setCities(citiesData);

        // Fetch Featured Events
        const { data: eventsData, error } = await supabase
          .from('events')
          .select(`
            id,
            title,
            start_date,
            city:cities(name_en, name_ja),
            event_images(image_url)
          `)
          .eq('is_featured', true)
          .eq('status', 'active')
          .limit(3);

        if (eventsData) {
            // @ts-ignore
            setFeaturedEvents(eventsData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSearch = () => {
    let url = '/events?';
    if (searchQuery) url += `search=${encodeURIComponent(searchQuery)}&`;
    if (selectedCity) url += `city=${encodeURIComponent(selectedCity)}`;
    navigate(url);
  };

  return (
    <div className="space-y-12">
      <Helmet>
        <title>Japan Events - Discover Local Concerts, Festivals & Meetups</title>
        <meta name="description" content="Find the best events in Japan. From Tokyo concerts to Kyoto festivals, discover what's happening near you." />
        <meta name="keywords" content="Japan events, Tokyo concerts, Kyoto festivals, Osaka nightlife, things to do in Japan" />
        <meta property="og:title" content="Japan Events - Discover Local Experiences" />
        <meta property="og:description" content="Find the best events in Japan. From Tokyo concerts to Kyoto festivals, discover what's happening near you." />
        <meta property="og:type" content="website" />
      </Helmet>

      {/* Hero Section */}
      <section className="relative bg-indigo-700 text-white">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80"
            alt="Japan Events Hero"
            className="w-full h-full object-cover opacity-30"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
              {t('home.hero_title')}
            </h1>
            <p className="text-xl md:text-2xl text-indigo-100 mb-8 max-w-3xl mx-auto">
              {t('home.hero_subtitle')}
            </p>
            
            {/* Search Bar & City Selector */}
            <div className="max-w-3xl mx-auto bg-white rounded-lg p-2 flex flex-col md:flex-row shadow-lg space-y-2 md:space-y-0">
              <div className="flex-grow flex items-center px-4 border-b md:border-b-0 md:border-r border-gray-200 py-2">
                <Search className="h-5 w-5 text-gray-400 mr-3" />
                <input
                  type="text"
                  placeholder={t('home.search_placeholder')}
                  className="w-full focus:outline-none text-gray-900"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex-shrink-0 flex items-center px-4 py-2">
                <MapPin className="h-5 w-5 text-gray-400 mr-2" />
                <select 
                    className="focus:outline-none text-gray-900 bg-transparent"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                >
                    <option value="">{t('home.browse_by_city')}</option>
                    {cities.map((city) => (
                        <option key={city.id} value={city.id}>
                            {i18n.language === 'ja' ? city.name_ja : city.name_en}
                        </option>
                    ))}
                </select>
              </div>
              <Button size="lg" className="md:ml-2 w-full md:w-auto" onClick={handleSearch}>
                Search
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">{t('home.featured_events')}</h2>
        
        {loading ? (
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg shadow-md overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200"></div>
                <div className="p-6">
                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                </div>
                </div>
            ))}
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredEvents.map((event) => (
                <Link to={`/events/${event.id}`} key={event.id} className="group">
                    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all duration-300 h-full flex flex-col">
                    <div className="relative h-48 overflow-hidden">
                        <img 
                            src={event.event_images?.[0]?.image_url || 'https://via.placeholder.com/400x300'} 
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-0 right-0 bg-coral-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                            Featured
                        </div>
                    </div>
                    <div className="p-6 flex-grow flex flex-col">
                        <div className="flex items-center text-sm text-gray-500 mb-2">
                            <Calendar className="h-4 w-4 mr-1" />
                            {format(new Date(event.start_date), 'MMM d, yyyy')}
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">{event.title}</h3>
                        <div className="mt-auto flex items-center text-sm text-gray-500">
                            <MapPin className="h-4 w-4 mr-1" />
                            {i18n.language === 'ja' ? event.city?.name_ja : event.city?.name_en}
                        </div>
                    </div>
                    </div>
                </Link>
            ))}
            </div>
        )}
      </section>

      {/* Ad Banner Area */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <AdBanner position="content" />
      </section>
    </div>
  );
};
