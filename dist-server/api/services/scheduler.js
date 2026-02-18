import cron from 'node-cron';
import { scrapeEvents } from './scraper.js';
export const initScheduler = () => {
    // Schedule a task to run every day at 3:00 AM
    // Cron syntax: "0 3 * * *" -> At 03:00 on every day-of-month.
    cron.schedule('0 3 * * *', async () => {
        console.log('Running scheduled daily scrape at 3:00 AM...');
        // List of cities to scrape
        const cities = ['Tokyo', 'Osaka', 'Kyoto', 'Yokohama', 'Sapporo', 'Fukuoka', 'Nagoya', 'Okinawa'];
        for (const city of cities) {
            try {
                console.log(`Starting scrape for ${city}...`);
                const events = await scrapeEvents(city);
                console.log(`Successfully scraped ${events.length} events for ${city}.`);
                // Add a small delay between cities to be polite to the target server
                await new Promise(resolve => setTimeout(resolve, 5000));
            }
            catch (error) {
                console.error(`Error scraping ${city}:`, error);
            }
        }
        console.log('Daily scrape completed.');
    });
    console.log('Scheduler initialized: Daily scrape set for 3:00 AM.');
};
