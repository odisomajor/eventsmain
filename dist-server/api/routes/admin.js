import express from 'express';
import { scrapeEvents } from '../services/scraper.js';
const router = express.Router();
router.post('/scrape', async (req, res, next) => {
    console.log('Scrape request received', req.body);
    const { city } = req.body;
    if (!city) {
        return res.status(400).json({ error: 'City is required' });
    }
    try {
        console.log('Calling scrapeEvents for city:', city);
        const events = await scrapeEvents(city);
        res.json({ message: 'Scraping completed', count: events.length, events });
    }
    catch (error) {
        console.log('Scraping error in route (LOG):', error);
        // res.status(500).json({ error: 'Scraping failed' });
        next(error);
    }
});
export default router;
