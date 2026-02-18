-- Insert Cities
INSERT INTO cities (name_ja, name_en, prefecture_ja, prefecture_en, latitude, longitude) VALUES
('東京', 'Tokyo', '東京都', 'Tokyo', 35.6762, 139.6503),
('大阪', 'Osaka', '大阪府', 'Osaka', 34.6937, 135.5023),
('京都', 'Kyoto', '京都府', 'Kyoto', 35.0116, 135.7681),
('横浜', 'Yokohama', '神奈川県', 'Kanagawa', 35.4437, 139.6380),
('札幌', 'Sapporo', '北海道', 'Hokkaido', 43.0618, 141.3545),
('福岡', 'Fukuoka', '福岡県', 'Fukuoka', 33.5902, 130.4017),
('名古屋', 'Nagoya', '愛知県', 'Aichi', 35.1815, 136.9066),
('沖縄', 'Okinawa', '沖縄県', 'Okinawa', 26.2124, 127.6809)
ON CONFLICT DO NOTHING;

-- Insert Mock Events
DO $$
DECLARE
    tokyo_id UUID;
    osaka_id UUID;
    kyoto_id UUID;
    music_cat_id UUID;
    culture_cat_id UUID;
    food_cat_id UUID;
    tech_cat_id UUID;
    user_id UUID;
    event1_id UUID;
    event2_id UUID;
    event3_id UUID;
    event4_id UUID;
BEGIN
    -- Get IDs
    SELECT id INTO tokyo_id FROM cities WHERE name_en = 'Tokyo';
    SELECT id INTO osaka_id FROM cities WHERE name_en = 'Osaka';
    SELECT id INTO kyoto_id FROM cities WHERE name_en = 'Kyoto';
    
    SELECT id INTO music_cat_id FROM categories WHERE slug = 'music';
    SELECT id INTO culture_cat_id FROM categories WHERE slug = 'culture';
    SELECT id INTO food_cat_id FROM categories WHERE slug = 'food';
    SELECT id INTO tech_cat_id FROM categories WHERE slug = 'technology';
    
    -- Create a dummy user
    INSERT INTO users (email, password_hash, name, is_verified)
    VALUES ('admin@example.com', 'hashed_password', 'Admin', true)
    ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
    RETURNING id INTO user_id;

    -- Insert Events
    INSERT INTO events (user_id, category_id, city_id, title, description, start_date, end_date, venue_name, venue_address, price, status, is_featured)
    VALUES
    (user_id, music_cat_id, tokyo_id, 'Tokyo Summer Jazz Festival', 'Annual jazz festival featuring top artists from around the world.', NOW() + INTERVAL '1 month', NOW() + INTERVAL '1 month 2 days', 'Yoyogi Park', '2-1 Yoyogikamizonocho, Shibuya City, Tokyo', 5000, 'active', true)
    RETURNING id INTO event1_id;

    INSERT INTO events (user_id, category_id, city_id, title, description, start_date, end_date, venue_name, venue_address, price, status, is_featured)
    VALUES
    (user_id, culture_cat_id, kyoto_id, 'Kyoto Traditional Arts Exhibition', 'Experience the beauty of traditional Japanese arts and crafts.', NOW() + INTERVAL '2 weeks', NOW() + INTERVAL '3 weeks', 'Kyoto International Conference Center', '422 Iwakura Osagicho, Sakyo Ward, Kyoto', 1200, 'active', true)
    RETURNING id INTO event2_id;

    INSERT INTO events (user_id, category_id, city_id, title, description, start_date, end_date, venue_name, venue_address, price, status, is_featured)
    VALUES
    (user_id, food_cat_id, osaka_id, 'Osaka Street Food Carnival', 'Taste the best street food Osaka has to offer.', NOW() + INTERVAL '5 days', NOW() + INTERVAL '7 days', 'Dotonbori', 'Dotonbori, Chuo Ward, Osaka', 0, 'active', false)
    RETURNING id INTO event3_id;

    INSERT INTO events (user_id, category_id, city_id, title, description, start_date, end_date, venue_name, venue_address, price, status, is_featured)
    VALUES
    (user_id, tech_cat_id, tokyo_id, 'Japan Tech Week 2024', 'The largest technology exhibition in Japan.', NOW() + INTERVAL '2 months', NOW() + INTERVAL '2 months 3 days', 'Tokyo Big Sight', '3-11-1 Ariake, Koto City, Tokyo', 3000, 'active', true)
    RETURNING id INTO event4_id;

    -- Insert Images
    INSERT INTO event_images (event_id, image_url, is_primary) VALUES
    (event1_id, 'https://images.unsplash.com/photo-1514525253440-b393452e3383?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', true),
    (event2_id, 'https://images.unsplash.com/photo-1528360983277-13d9b152c6d1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', true),
    (event3_id, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', true),
    (event4_id, 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80', true);

END $$;
