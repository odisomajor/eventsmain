import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Search, Filter } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { format } from 'date-fns';
import { clsx } from 'clsx';

interface Event {
  id: string;
  title: string;
  start_date: string;
  price: number;
  city: {
    id: string;
    name_en: string;
    name_ja: string;
  };
  category: {
    id: string;
    name_en: string;
    name_ja: string;
    color: string;
  };
  event_images: {
    image_url: string;
  }[];
}

interface Category {
  id: string;
  name_en: string;
  name_ja: string;
}

interface City {
  id: string;
  name_en: string;
  name_ja: string;
}

export const Events: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Filter States
  const searchQuery = searchParams.get('search') || '';
  const selectedCity = searchParams.get('city') || '';
  const selectedCategory = searchParams.get('category') || '';
  const dateFrom = searchParams.get('dateFrom') || '';
  const dateTo = searchParams.get('dateTo') || '';

  useEffect(() => {
    const fetchFilters = async () => {
      const { data: catData } = await supabase.from('categories').select('*').order('sort_order');
      if (catData) setCategories(catData);

      const { data: cityData } = await supabase.from('cities').select('*').order('name_en');
      if (cityData) setCities(cityData);
    };

    fetchFilters();
  }, []);

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('events')
          .select(`
            id,
            title,
            start_date,
            price,
            city:cities(id, name_en, name_ja),
            category:categories(id, name_en, name_ja, color),
            event_images(image_url)
          `)
          .eq('status', 'active')
          .order('start_date', { ascending: true });

        if (searchQuery) {
          query = query.ilike('title', `%${searchQuery}%`);
        }

        if (selectedCity) {
          query = query.eq('city_id', selectedCity);
        }

        if (selectedCategory) {
          query = query.eq('category_id', selectedCategory);
        }

        if (dateFrom) {
          query = query.gte('start_date', dateFrom);
        }

        if (dateTo) {
          query = query.lte('end_date', dateTo);
        }

        const { data, error } = await query;

        if (error) throw error;
        
        // @ts-ignore
        setEvents(data || []);
      } catch (error) {
        console.error('Error fetching events:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [searchQuery, selectedCity, selectedCategory, dateFrom, dateTo]);

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Helmet>
        <title>All Events in Japan | Japan Events</title>
        <meta name="description" content="Browse upcoming events, concerts, festivals, and exhibitions across Japan. Filter by city, date, and category." />
        <meta name="keywords" content="events calendar, Tokyo events, Osaka events, Kyoto festivals, Japan concert schedule" />
      </Helmet>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Filters Sidebar (Desktop) / Mobile Toggle */}
        <div className="md:w-1/4">
          <div className="md:hidden mb-4">
            <Button onClick={() => setShowFilters(!showFilters)} variant="outline" className="w-full">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>

          <div className={clsx("space-y-6 bg-white p-6 rounded-lg shadow-sm border border-gray-100", {
            'hidden md:block': !showFilters,
            'block': showFilters
          })}>
            <div className="flex justify-between items-center">
              <h2 className="font-semibold text-lg text-gray-900">Filters</h2>
              <button onClick={clearFilters} className="text-sm text-indigo-600 hover:text-indigo-800">
                Reset
              </button>
            </div>

            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => updateFilter('search', e.target.value)}
                  className="pl-9 w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                  placeholder="Event name..."
                />
              </div>
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <select
                value={selectedCity}
                onChange={(e) => updateFilter('city', e.target.value)}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              >
                <option value="">All Cities</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {i18n.language === 'ja' ? city.name_ja : city.name_en}
                  </option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <div className="space-y-2">
                {categories.map((category) => (
                  <label key={category.id} className="flex items-center">
                    <input
                      type="radio"
                      name="category"
                      value={category.id}
                      checked={selectedCategory === category.id}
                      onChange={(e) => updateFilter('category', e.target.value)}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      {i18n.language === 'ja' ? category.name_ja : category.name_en}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => updateFilter('dateFrom', e.target.value)}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => updateFilter('dateTo', e.target.value)}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                />
              </div>
            </div>
            
            {/* Sidebar Ad */}
            <div className="mt-8 bg-gray-100 rounded-lg h-64 flex items-center justify-center border-2 border-dashed border-gray-300">
                <span className="text-gray-400 text-sm text-center px-4">Advertisement<br/>(300x250)</span>
            </div>
          </div>
        </div>

        {/* Events Grid */}
        <div className="md:w-3/4">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            {events.length} Events Found
          </h1>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white rounded-lg shadow-md h-80 animate-pulse">
                    <div className="h-48 bg-gray-200"></div>
                    <div className="p-4 space-y-2">
                        <div className="h-4 bg-gray-200 w-3/4"></div>
                        <div className="h-4 bg-gray-200 w-1/2"></div>
                    </div>
                </div>
              ))}
            </div>
          ) : events.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <Link to={`/events/${event.id}`} key={event.id} className="group block">
                  <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all duration-300 h-full flex flex-col">
                    <div className="relative h-48 overflow-hidden bg-gray-100">
                      <img
                        src={event.event_images?.[0]?.image_url || 'https://via.placeholder.com/400x300'}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-semibold text-gray-700 shadow-sm">
                        {event.price === 0 ? 'Free' : `¥${event.price.toLocaleString()}`}
                      </div>
                    </div>
                    <div className="p-4 flex-grow flex flex-col">
                      <div className="flex items-center text-xs text-indigo-600 font-semibold mb-2">
                         <span 
                            className="inline-block w-2 h-2 rounded-full mr-2" 
                            style={{ backgroundColor: event.category?.color || '#4F46E5' }}
                         ></span>
                         {i18n.language === 'ja' ? event.category?.name_ja : event.category?.name_en}
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                        {event.title}
                      </h3>
                      <div className="mt-auto space-y-1 text-sm text-gray-500">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2" />
                          {format(new Date(event.start_date), 'MMM d, yyyy • h:mm a')}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2" />
                          {i18n.language === 'ja' ? event.city?.name_ja : event.city?.name_en}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <p className="text-gray-500 text-lg">No events found matching your criteria.</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={clearFilters}
              >
                Clear all filters
              </Button>
            </div>
          )}
          
          {/* In-feed Ad */}
          {events.length > 0 && (
             <div className="mt-8 bg-gray-100 rounded-lg h-24 flex items-center justify-center border-2 border-dashed border-gray-300">
                <span className="text-gray-400 font-medium">Advertisement Banner (Leaderboard)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
