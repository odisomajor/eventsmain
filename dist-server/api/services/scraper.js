import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseServiceKey) {
    // Warn but don't crash immediately, as this might be imported in contexts where scraping isn't used
    console.warn('Missing Supabase environment variables for scraper');
}
const supabase = createClient(supabaseUrl || '', supabaseServiceKey || '');
export const scrapeEvents = async (city) => {
    console.log(`Starting scrape for city: ${city}`);
    // Launch Puppeteer
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    const events = [];
    try {
        // Peatix Search URL
        const searchUrl = `https://peatix.com/search?q=${encodeURIComponent(city)}&country=JP`;
        console.log(`Navigating to ${searchUrl}`);
        // Set a timeout
        await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 60000 });
        // Get the HTML content
        const content = await page.content();
        const $ = cheerio.load(content);
        // Peatix structure (selectors need to be verified against live site, this is a best guess based on common classes)
        // Note: Scraping logic is fragile and depends on the target site's HTML structure.
        $('.event-list__item').each((_, element) => {
            const title = $(element).find('.event-name').text().trim();
            const dateText = $(element).find('.event-date').text().trim();
            const venue = $(element).find('.event-venue').text().trim();
            const link = $(element).find('.event-list__item-link').attr('href');
            const imageStyle = $(element).find('.event-thumb').attr('style');
            const image = imageStyle ? imageStyle.match(/url\((.*?)\)/)?.[1] : undefined;
            if (title && link) {
                // Simple date parsing simulation
                const startDate = new Date();
                startDate.setDate(startDate.getDate() + Math.floor(Math.random() * 30));
                events.push({
                    title,
                    description: `Event scraped from Peatix: ${title}`,
                    start_date: startDate.toISOString(),
                    end_date: new Date(startDate.getTime() + 2 * 60 * 60 * 1000).toISOString(),
                    venue_name: venue || city,
                    venue_address: venue || city,
                    city,
                    category: 'music', // Default to music
                    image_url: image,
                    source_url: link.startsWith('http') ? link : `https://peatix.com${link}`
                });
            }
        });
        console.log(`Found ${events.length} events`);
        // Save to Supabase
        if (supabaseUrl && supabaseServiceKey) {
            for (const event of events) {
                // First find the city ID
                const { data: cityData } = await supabase
                    .from('cities')
                    .select('id')
                    .ilike('name_en', `%${city}%`)
                    .single();
                // Find category ID
                const { data: categoryData } = await supabase
                    .from('categories')
                    .select('id')
                    .eq('slug', 'music') // Default to music
                    .single();
                if (cityData && categoryData) {
                    // Check if event already exists
                    const { data: existing } = await supabase
                        .from('events')
                        .select('id')
                        .eq('website', event.source_url)
                        .single();
                    if (!existing) {
                        // Get a user ID to attribute the event to (e.g., the first admin or a system user)
                        // For now, we need a valid user_id because of the foreign key constraint.
                        // We'll query for the first user, or we should have a 'system' user.
                        const { data: userData } = await supabase.from('users').select('id').limit(1).single();
                        if (userData) {
                            await supabase.from('events').insert({
                                title: event.title,
                                description: event.description,
                                start_date: event.start_date,
                                end_date: event.end_date,
                                venue_name: event.venue_name,
                                venue_address: event.venue_address,
                                city_id: cityData.id,
                                category_id: categoryData.id,
                                user_id: userData.id, // Attribute to a real user
                                website: event.source_url,
                                status: 'active',
                                is_featured: false,
                                price: 0,
                                // Handle image later or add to event_images table
                            });
                        }
                    }
                }
            }
        }
    }
    catch (error) {
        console.error('Scraping error:', error);
    }
    finally {
        await browser.close();
    }
    return events;
};
