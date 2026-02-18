import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { BarChart, Users, Calendar, MapPin, RefreshCw, AlertTriangle } from 'lucide-react';

interface Stats {
  eventsCount: number;
  usersCount: number;
  citiesCount: number;
}

export const Admin: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({ eventsCount: 0, usersCount: 0, citiesCount: 0 });
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [scrapeCity, setScrapeCity] = useState('Tokyo');
  const [scrapeResult, setScrapeResult] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      // Simple admin check (replace with robust role-based check in production)
      // For demo purposes, we'll allow any authenticated user to view this page
      // In a real app, you'd check user.email or a 'role' column in the users table
      setIsAdmin(true); 
      
      fetchStats();
    };

    checkAdmin();
  }, [navigate]);

  const fetchStats = async () => {
    try {
      const { count: eventsCount } = await supabase.from('events').select('*', { count: 'exact', head: true });
      const { count: usersCount } = await supabase.from('users').select('*', { count: 'exact', head: true });
      const { count: citiesCount } = await supabase.from('cities').select('*', { count: 'exact', head: true });

      setStats({
        eventsCount: eventsCount || 0,
        usersCount: usersCount || 0,
        citiesCount: citiesCount || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScrape = async () => {
    setScraping(true);
    setScrapeResult(null);

    try {
      const response = await fetch('/api/admin/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ city: scrapeCity }),
      });

      const data = await response.json();

      if (response.ok) {
        setScrapeResult(`Success! Scraped ${data.count} events for ${scrapeCity}.`);
        fetchStats(); // Refresh stats
      } else {
        setScrapeResult(`Error: ${data.error || 'Scraping failed'}`);
      }
    } catch (error) {
      setScrapeResult('Error: Failed to connect to server');
    } finally {
      setScraping(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 w-1/4 rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null; // Or redirect
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
          <div className="p-3 rounded-full bg-indigo-100 text-indigo-600 mr-4">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Events</p>
            <p className="text-2xl font-bold text-gray-900">{stats.eventsCount}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
          <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Users</p>
            <p className="text-2xl font-bold text-gray-900">{stats.usersCount}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
          <div className="p-3 rounded-full bg-orange-100 text-orange-600 mr-4">
            <MapPin className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Cities</p>
            <p className="text-2xl font-bold text-gray-900">{stats.citiesCount}</p>
          </div>
        </div>
      </div>

      {/* Scraper Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
        <div className="flex items-center mb-6">
          <RefreshCw className="h-5 w-5 text-gray-500 mr-2" />
          <h2 className="text-xl font-bold text-gray-900">Event Scraper</h2>
        </div>

        <div className="max-w-xl">
          <p className="text-gray-600 mb-4">
            Trigger the scraper to fetch latest events from external sources for a specific city.
            Note: This process might take a minute.
          </p>

          <div className="flex gap-4 mb-4">
            <select
              value={scrapeCity}
              onChange={(e) => setScrapeCity(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
            >
              <option value="Tokyo">Tokyo</option>
              <option value="Osaka">Osaka</option>
              <option value="Kyoto">Kyoto</option>
              <option value="Yokohama">Yokohama</option>
              <option value="Sapporo">Sapporo</option>
              <option value="Fukuoka">Fukuoka</option>
              <option value="Nagoya">Nagoya</option>
              <option value="Okinawa">Okinawa</option>
            </select>
            <Button onClick={handleScrape} disabled={scraping}>
              {scraping ? 'Scraping...' : 'Start Scrape'}
            </Button>
          </div>

          {scrapeResult && (
            <div className={`p-4 rounded-md ${scrapeResult.startsWith('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
              {scrapeResult.startsWith('Error') && <AlertTriangle className="h-4 w-4 inline mr-2" />}
              {scrapeResult}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
