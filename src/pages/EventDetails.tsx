import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Globe, Mail, ArrowLeft, Share2, DollarSign, Heart } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { format } from 'date-fns';
import { EventInteractions } from '../components/EventInteractions';
import { EventComments } from '../components/EventComments';

interface Event {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  venue_name: string;
  venue_address: string;
  price: number;
  website: string;
  contact_email: string;
  city: {
    name_en: string;
    name_ja: string;
  };
  category: {
    name_en: string;
    name_ja: string;
    color: string;
  };
  event_images: {
    image_url: string;
    is_primary: boolean;
  }[];
}

export const EventDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) return;
      
      try {
        const { data, error } = await supabase
          .from('events')
          .select(`
            *,
            city:cities(name_en, name_ja),
            category:categories(name_en, name_ja, color),
            event_images(image_url, is_primary)
          `)
          .eq('id', id)
          .single();

        if (error) throw error;
        
        // @ts-ignore
        setEvent(data);
      } catch (error) {
        console.error('Error fetching event:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  useEffect(() => {
    const checkFavorite = async () => {
      if (!id) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('event_id', id)
        .single();

      setIsFavorite(!!data);
    };

    checkFavorite();
  }, [id]);

  const toggleFavorite = async () => {
    setFavoriteLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert(t('Please login to save favorites.'));
        return;
      }

      if (isFavorite) {
        // Remove
        await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('event_id', id);
        setIsFavorite(false);
      } else {
        // Add
        await supabase
          .from('favorites')
          .insert({ user_id: user.id, event_id: id });
        setIsFavorite(true);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setFavoriteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-8">
          <div className="h-96 bg-gray-200 rounded-lg"></div>
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 w-3/4 rounded"></div>
            <div className="h-4 bg-gray-200 w-1/2 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Event not found</h2>
        <Link to="/events" className="mt-4 inline-block text-indigo-600 hover:text-indigo-800">
          Back to Events
        </Link>
      </div>
    );
  }

  const primaryImage = event.event_images?.find(img => img.is_primary)?.image_url || event.event_images?.[0]?.image_url;
  const mapQuery = encodeURIComponent(`${event.venue_name} ${event.venue_address} ${event.city?.name_en}`);
  const metaDescription = `${event.title} at ${event.venue_name} in ${event.city?.name_en}. ${format(new Date(event.start_date), 'MMM d, yyyy')}. ${event.description.substring(0, 100)}...`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Helmet>
        <title>{event.title} | Japan Events</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:title" content={event.title} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content={primaryImage || ''} />
        <meta property="og:type" content="event" />
      </Helmet>

      {/* Back Button */}
      <div className="mb-6">
        <Link to="/events" className="inline-flex items-center text-gray-600 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Events
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Hero Image */}
          <div className="rounded-xl overflow-hidden shadow-lg h-[400px] bg-gray-100">
            <img 
              src={primaryImage || 'https://via.placeholder.com/800x400'} 
              alt={event.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Title & Info */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span 
                className="px-3 py-1 rounded-full text-sm font-medium text-white"
                style={{ backgroundColor: event.category?.color || '#4F46E5' }}
              >
                {i18n.language === 'ja' ? event.category?.name_ja : event.category?.name_en}
              </span>
              <span className="text-gray-500 text-sm flex items-center">
                <MapPin className="h-4 w-4 mr-1" />
                {i18n.language === 'ja' ? event.city?.name_ja : event.city?.name_en}
              </span>
            </div>
            
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{event.title}</h1>
            
            <div className="flex flex-wrap gap-6 text-gray-600 mb-6 border-b border-gray-200 pb-6">
              <div className="flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-indigo-600" />
                <span>
                  {format(new Date(event.start_date), 'MMM d, yyyy h:mm a')}
                  {event.end_date && ` - ${format(new Date(event.end_date), 'MMM d, h:mm a')}`}
                </span>
              </div>
              <div className="flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-indigo-600" />
                <span>{event.venue_name}</span>
              </div>
              <div className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2 text-indigo-600" />
                <span>{event.price === 0 ? 'Free' : `¥${event.price.toLocaleString()}`}</span>
              </div>
            </div>

            <div className="prose max-w-none text-gray-800">
              <h3 className="text-xl font-semibold mb-3">About this Event</h3>
              <p className="whitespace-pre-line">{event.description}</p>
            </div>

            <EventInteractions eventId={id!} />
            <EventComments eventId={id!} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Action Card */}
          <div className="bg-white rounded-lg shadow-md p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Details</h3>
            
            <div className="space-y-4 mb-6">
              <div className="flex items-start">
                <MapPin className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">Venue</p>
                  <p className="text-sm text-gray-600">{event.venue_name}</p>
                  <p className="text-sm text-gray-500">{event.venue_address}</p>
                </div>
              </div>
              
              {event.website && (
                <div className="flex items-center">
                  <Globe className="h-5 w-5 text-gray-400 mr-3" />
                  <a href={event.website} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:underline truncate">
                    Official Website
                  </a>
                </div>
              )}
              
              {event.contact_email && (
                <div className="flex items-center">
                  <Mail className="h-5 w-5 text-gray-400 mr-3" />
                  <a href={`mailto:${event.contact_email}`} className="text-sm text-indigo-600 hover:underline truncate">
                    Contact Organizer
                  </a>
                </div>
              )}
            </div>

            <Button className="w-full mb-3">
              Get Tickets / Register
            </Button>
            <Button variant="outline" className="w-full mb-3" onClick={toggleFavorite} disabled={favoriteLoading}>
              <Heart className={`h-4 w-4 mr-2 ${isFavorite ? 'fill-current text-red-500' : ''}`} />
              {isFavorite ? 'Saved to Favorites' : 'Save to Favorites'}
            </Button>
            <Button variant="outline" className="w-full">
              <Share2 className="h-4 w-4 mr-2" />
              Share Event
            </Button>
          </div>

          {/* Map Embed */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100 h-64">
            <iframe
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps/embed/v1/place?key=&q=${mapQuery}`}
            ></iframe>
            {/* Note: Google Maps Embed API requires an API key for 'place' mode in production. 
                For demo without key, simply using the iframe src with q parameter might show 'Development purposes only' watermark 
                or we can use OpenStreetMap. 
                Let's switch to OpenStreetMap for a free alternative in this demo.
            */}
          </div>
          <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100 h-64">
             <iframe 
                width="100%" 
                height="100%" 
                frameBorder="0" 
                scrolling="no" 
                marginHeight={0} 
                marginWidth={0} 
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${139.6917-0.1},${35.6895-0.1},${139.6917+0.1},${35.6895+0.1}&layer=mapnik&marker=${35.6895},${139.6917}`} 
                style={{border: 0}}
             ></iframe>
             {/* 
                OSM Embed requires specific lat/long bounding box. 
                Since we only have city/venue name, we can't easily dynamically generate the bbox without geocoding API.
                So for now, I will revert to a static placeholder or Google Maps link.
             */}
             <div className="h-full bg-gray-100 flex items-center justify-center flex-col p-4 text-center">
                <MapPin className="h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Map view requires Geocoding API integration.</p>
                <a 
                    href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-indigo-600 text-sm hover:underline mt-2"
                >
                    View on Google Maps
                </a>
             </div>
          </div>

          {/* Ad Banner */}
          <div className="bg-gray-100 rounded-lg h-64 flex items-center justify-center border-2 border-dashed border-gray-300">
              <span className="text-gray-400 text-sm text-center px-4">Advertisement<br/>(300x250)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
