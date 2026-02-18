import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { useTranslation } from 'react-i18next';

const eventSchema = z.object({
  title: z.string().min(5, 'Title is required'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  city_id: z.string().min(1, 'City is required'),
  category_id: z.string().min(1, 'Category is required'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  venue_name: z.string().min(1, 'Venue name is required'),
  venue_address: z.string().min(1, 'Venue address is required'),
  price: z.string(),
  image_url: z.string().optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
  contact_email: z.string().email('Invalid email').optional().or(z.literal('')),
});

type EventFormValues = z.infer<typeof eventSchema>;

interface Option {
  id: string;
  name: string;
}

export const EditEvent: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [cities, setCities] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
  });

  useEffect(() => {
    const fetchData = async () => {
      // Check Auth
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login', { state: { message: 'Please login to edit events.' } });
        return;
      }

      // Fetch Options
      const { data: cityData } = await supabase.from('cities').select('id, name_en, name_ja').order('name_en');
      if (cityData) {
        setCities(cityData.map(c => ({ id: c.id, name: i18n.language === 'ja' ? c.name_ja : c.name_en })));
      }

      const { data: catData } = await supabase.from('categories').select('id, name_en, name_ja').order('sort_order');
      if (catData) {
        setCategories(catData.map(c => ({ id: c.id, name: i18n.language === 'ja' ? c.name_ja : c.name_en })));
      }

      // Fetch Event Data
      if (id) {
        const { data: event, error } = await supabase
          .from('events')
          .select(`
            *,
            event_images(image_url, is_primary)
          `)
          .eq('id', id)
          .single();

        if (error || !event) {
          console.error('Error fetching event:', error);
          navigate('/dashboard');
          return;
        }

        // Verify ownership
        if (event.user_id !== user.id) {
          alert('You are not authorized to edit this event.');
          navigate('/dashboard');
          return;
        }

        // Pre-fill form
        reset({
          title: event.title,
          description: event.description,
          city_id: event.city_id,
          category_id: event.category_id,
          start_date: new Date(event.start_date).toISOString().slice(0, 16), // Format for datetime-local
          end_date: new Date(event.end_date).toISOString().slice(0, 16),
          venue_name: event.venue_name,
          venue_address: event.venue_address,
          price: String(event.price), // Convert number to string for input
          website: event.website || '',
          contact_email: event.contact_email || '',
          image_url: event.event_images?.[0]?.image_url || ''
        });

        if (event.event_images?.[0]?.image_url) {
            setPreviewUrl(event.event_images[0].image_url);
        }
      }
      setInitialLoading(false);
    };

    fetchData();
  }, [id, navigate, i18n.language, reset]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const onSubmit = async (data: EventFormValues) => {
    if (!id) return;
    setLoading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      let imageUrl = data.image_url;

      // Handle Image Upload if changed
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('event-images')
          .upload(fileName, selectedFile);
          
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('event-images')
          .getPublicUrl(fileName);
          
        imageUrl = publicUrl;
      }

      // Update Event
      const { error: eventError } = await supabase
        .from('events')
        .update({
          title: data.title,
          description: data.description,
          city_id: data.city_id,
          category_id: data.category_id,
          start_date: new Date(data.start_date).toISOString(),
          end_date: new Date(data.end_date).toISOString(),
          venue_name: data.venue_name,
          venue_address: data.venue_address,
          price: Number(data.price),
          website: data.website || null,
          contact_email: data.contact_email || null,
        })
        .eq('id', id);

      if (eventError) throw eventError;

      // Update Image if changed
      // Simplified logic: If new image uploaded or URL changed, update the primary image record
      // Ideally we might want to manage multiple images, but for now we stick to one primary image.
      if (imageUrl && imageUrl !== data.image_url) {
          // Delete old images (optional, but keeps clean)
          await supabase.from('event_images').delete().eq('event_id', id);
          
          // Insert new image
          const { error: imageError } = await supabase
          .from('event_images')
          .insert({
            event_id: id,
            image_url: imageUrl,
            is_primary: true
          });
          
          if (imageError) console.error('Error updating image:', imageError);
      } else if (imageUrl && !selectedFile) {
           // Case: URL updated manually in text field without file upload
           // Check if it's different from what we fetched? 
           // For simplicity, we can upsert or check if exists. 
           // Let's just do a delete/insert for now to ensure consistency if the user changed the URL string.
           // However, avoiding unnecessary deletes is better. 
           // Let's assume if selectedFile is null, and imageUrl is present, user might have kept old URL or pasted new one.
           
           // We can check against the initial value if we stored it, but delete/insert is safe enough for this MVP.
            await supabase.from('event_images').delete().eq('event_id', id);
            await supabase.from('event_images').insert({
                event_id: id,
                image_url: imageUrl,
                is_primary: true
            });
      }

      navigate('/dashboard');
    } catch (error) {
      console.error('Error updating event:', error);
      alert('Failed to update event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="animate-pulse space-y-4">
                <div className="h-8 bg-gray-200 w-1/4 rounded"></div>
                <div className="h-96 bg-gray-200 rounded"></div>
            </div>
        </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Edit Event</h1>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Event Title</label>
            <input
              type="text"
              {...register('title')}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
            />
            {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              rows={4}
              {...register('description')}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
            />
            {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700">City</label>
              <select
                {...register('city_id')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              >
                <option value="">Select City</option>
                {cities.map(city => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
              {errors.city_id && <p className="mt-1 text-sm text-red-600">{errors.city_id.message}</p>}
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <select
                {...register('category_id')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              >
                <option value="">Select Category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              {errors.category_id && <p className="mt-1 text-sm text-red-600">{errors.category_id.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Start Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Start Date & Time</label>
              <input
                type="datetime-local"
                {...register('start_date')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.start_date && <p className="mt-1 text-sm text-red-600">{errors.start_date.message}</p>}
            </div>

            {/* End Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700">End Date & Time</label>
              <input
                type="datetime-local"
                {...register('end_date')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.end_date && <p className="mt-1 text-sm text-red-600">{errors.end_date.message}</p>}
            </div>
          </div>

          {/* Venue Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Venue Name</label>
              <input
                type="text"
                {...register('venue_name')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.venue_name && <p className="mt-1 text-sm text-red-600">{errors.venue_name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Venue Address</label>
              <input
                type="text"
                {...register('venue_address')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.venue_address && <p className="mt-1 text-sm text-red-600">{errors.venue_address.message}</p>}
            </div>
          </div>

          {/* Price & Image */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Price (¥)</label>
              <input
                type="number"
                {...register('price')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.price && <p className="mt-1 text-sm text-red-600">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Event Image</label>
              <div className="mt-1 flex flex-col space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-indigo-50 file:text-indigo-700
                    hover:file:bg-indigo-100"
                />
                <div className="flex items-center space-x-2">
                    <span className="text-gray-400 text-xs">OR use URL:</span>
                    <input
                        type="text"
                        {...register('image_url')}
                        placeholder="https://..."
                        className="flex-grow rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
                    />
                </div>
              </div>
              {previewUrl && (
                <div className="mt-2">
                  <img src={previewUrl} alt="Preview" className="h-32 w-auto object-cover rounded" />
                </div>
              )}
            </div>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Website URL (Optional)</label>
              <input
                type="text"
                {...register('website')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.website && <p className="mt-1 text-sm text-red-600">{errors.website.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Email (Optional)</label>
              <input
                type="email"
                {...register('contact_email')}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
              />
              {errors.contact_email && <p className="mt-1 text-sm text-red-600">{errors.contact_email.message}</p>}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="button" variant="outline" className="mr-4" onClick={() => navigate('/dashboard')}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Updating...' : 'Update Event'}
          </Button>
        </div>
      </form>
    </div>
  );
};
