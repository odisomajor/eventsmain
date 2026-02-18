import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Calendar, MapPin } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { format } from 'date-fns';

interface Event {
  id: string;
  title: string;
  start_date: string;
  status: string;
  city: {
    name_en: string;
    name_ja: string;
  };
  event_images: {
    image_url: string;
  }[];
}

export const Dashboard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [favorites, setFavorites] = useState<Event[]>([]);
  const [activeTab, setActiveTab] = useState<'my_events' | 'favorites'>('my_events');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      setUser(user);
      await Promise.all([
        fetchUserEvents(user.id),
        fetchFavorites(user.id)
      ]);
      setLoading(false);
    };

    checkUser();
  }, [navigate]);

  const fetchUserEvents = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select(`
          id,
          title,
          start_date,
          status,
          city:cities(name_en, name_ja),
          event_images(image_url)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // @ts-ignore
      setEvents((data as any) || []);
    } catch (error) {
      console.error('Error fetching user events:', error);
    }
  };

  const fetchFavorites = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('favorites')
        .select(`
          event:events (
            id,
            title,
            start_date,
            status,
            city:cities(name_en, name_ja),
            event_images(image_url)
          )
        `)
        .eq('user_id', userId);

      if (error) throw error;

      // @ts-ignore
      const formattedFavorites = data?.map(item => item.event).filter(Boolean) || [];
      setFavorites(formattedFavorites as any);
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };

  const handleDelete = async (eventId: string) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;

    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);

      if (error) throw error;

      setEvents(events.filter(e => e.id !== eventId));
    } catch (error) {
      console.error('Error deleting event:', error);
      alert('Failed to delete event');
    }
  };

  const removeFavorite = async (eventId: string) => {
    if (!user) return;
    try {
        const { error } = await supabase
            .from('favorites')
            .delete()
            .eq('user_id', user.id)
            .eq('event_id', eventId);
        
        if (error) throw error;
        setFavorites(favorites.filter(e => e.id !== eventId));
    } catch (error) {
        console.error('Error removing favorite:', error);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 w-1/4 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <Button onClick={() => navigate('/submit-event')}>
          <Plus className="h-4 w-4 mr-2" />
          Create New Event
        </Button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('my_events')}
            className={`${
              activeTab === 'my_events'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            My Events ({events.length})
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`${
              activeTab === 'favorites'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Favorites ({favorites.length})
          </button>
        </nav>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        {activeTab === 'my_events' ? (
            events.length > 0 ? (
            <ul className="divide-y divide-gray-200">
                {events.map((event) => (
                <li key={event.id}>
                    <div className="px-4 py-4 sm:px-6 flex items-center justify-between">
                    <div className="flex items-center">
                        <div className="flex-shrink-0 h-16 w-16 bg-gray-100 rounded-md overflow-hidden">
                        <img 
                            src={event.event_images?.[0]?.image_url || 'https://via.placeholder.com/100'} 
                            alt="" 
                            className="h-full w-full object-cover"
                        />
                        </div>
                        <div className="ml-4">
                        <Link to={`/events/${event.id}`} className="text-lg font-medium text-indigo-600 hover:text-indigo-900">
                            {event.title}
                        </Link>
                        <div className="flex items-center text-sm text-gray-500 mt-1">
                            <Calendar className="h-4 w-4 mr-1" />
                            {format(new Date(event.start_date), 'MMM d, yyyy')}
                            <span className="mx-2">•</span>
                            <MapPin className="h-4 w-4 mr-1" />
                            {i18n.language === 'ja' ? event.city?.name_ja : event.city?.name_en}
                        </div>
                        <div className="mt-1">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            event.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                            {event.status}
                            </span>
                        </div>
                        </div>
                    </div>
                    <div className="flex space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => navigate(`/edit-event/${event.id}`)} className="text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50">
                        <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(event.id)} className="text-red-600 hover:text-red-900 hover:bg-red-50">
                        <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                    </div>
                </li>
                ))}
            </ul>
            ) : (
            <div className="text-center py-12">
                <p className="text-gray-500 text-lg mb-4">You haven't posted any events yet.</p>
                <Button onClick={() => navigate('/submit-event')}>
                Post your first event
                </Button>
            </div>
            )
        ) : (
            favorites.length > 0 ? (
                <ul className="divide-y divide-gray-200">
                    {favorites.map((event) => (
                    <li key={event.id}>
                        <div className="px-4 py-4 sm:px-6 flex items-center justify-between">
                        <div className="flex items-center">
                            <div className="flex-shrink-0 h-16 w-16 bg-gray-100 rounded-md overflow-hidden">
                            <img 
                                src={event.event_images?.[0]?.image_url || 'https://via.placeholder.com/100'} 
                                alt="" 
                                className="h-full w-full object-cover"
                            />
                            </div>
                            <div className="ml-4">
                            <Link to={`/events/${event.id}`} className="text-lg font-medium text-indigo-600 hover:text-indigo-900">
                                {event.title}
                            </Link>
                            <div className="flex items-center text-sm text-gray-500 mt-1">
                                <Calendar className="h-4 w-4 mr-1" />
                                {format(new Date(event.start_date), 'MMM d, yyyy')}
                                <span className="mx-2">•</span>
                                <MapPin className="h-4 w-4 mr-1" />
                                {i18n.language === 'ja' ? event.city?.name_ja : event.city?.name_en}
                            </div>
                            </div>
                        </div>
                        <div className="flex space-x-2">
                            <Button variant="ghost" size="sm" onClick={() => removeFavorite(event.id)} className="text-red-600 hover:text-red-900 hover:bg-red-50">
                                <Trash2 className="h-4 w-4 mr-1" />
                                Remove
                            </Button>
                        </div>
                        </div>
                    </li>
                    ))}
                </ul>
            ) : (
                <div className="text-center py-12">
                    <p className="text-gray-500 text-lg mb-4">You haven't saved any favorites yet.</p>
                    <Button variant="outline" onClick={() => navigate('/events')}>
                        Browse Events
                    </Button>
                </div>
            )
        )}
      </div>
    </div>
  );
};
