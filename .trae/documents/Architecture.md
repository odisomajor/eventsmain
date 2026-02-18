## 1. Architecture Design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Supabase Client SDK]
    C --> D[Supabase Auth Service]
    C --> E[Supabase Database]
    C --> F[Supabase Storage]
    
    G[Web Scraping Service] --> H[External Event Websites]
    G --> E
    
    I[Admin Dashboard] --> E
    
    subgraph "Frontend Layer"
        B
    end
    
    subgraph "Backend Services (Supabase)"
        D
        E
        F
    end
    
    subgraph "External Services"
        H
    end
    
    subgraph "Background Services"
        G
    end
```

## 2. Technology Description

- **Frontend**: React@18 + Next.js@14 + TypeScript + Tailwind CSS@3
- **Initialization Tool**: create-next-app
- **Backend**: Supabase (BaaS)
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Supabase Auth
- **File Storage**: Supabase Storage
- **Internationalization**: next-i18next
- **Web Scraping**: Puppeteer + Cheerio (serverless functions)
- **Maps**: Google Maps API / Mapbox GL JS
- **UI Components**: Headless UI + Radix UI
- **State Management**: React Context + SWR
- **Form Handling**: React Hook Form + Zod validation

## 3. Route Definitions

| Route | Purpose |
|-------|---------|
| / | Homepage with featured events and city selection |
| /events | Events listing page with filters and search |
| /events/[id] | Individual event details page |
| /events/category/[category] | Filtered events by category |
| /events/city/[city] | Filtered events by city |
| /dashboard | User dashboard for managing posted events |
| /submit-event | Event submission form for authenticated users |
| /auth/login | User login page |
| /auth/register | User registration page |
| /auth/reset-password | Password reset page |
| /profile | User profile management |
| /about | About page with platform information |
| /privacy | Privacy policy page |
| /terms | Terms of service page |

## 4. API Definitions

### 4.1 Authentication APIs

**User Registration**
```
POST /api/auth/register
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| email | string | true | User email address |
| password | string | true | User password (min 8 characters) |
| name | string | true | User display name |
| language | string | false | Preferred language (ja/en) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| user_id | string | Unique user identifier |
| email | string | Registered email address |
| message | string | Success confirmation |

**User Login**
```
POST /api/auth/login
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| email | string | true | User email address |
| password | string | true | User password |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| access_token | string | JWT access token |
| refresh_token | string | JWT refresh token |
| user | object | User profile data |

### 4.2 Event APIs

**Get Events (with filtering)**
```
GET /api/events
```

Query Parameters:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| city | string | false | Filter by city name |
| category | string | false | Filter by category |
| date_from | string | false | Start date (ISO format) |
| date_to | string | false | End date (ISO format) |
| price_min | number | false | Minimum price filter |
| price_max | number | false | Maximum price filter |
| page | number | false | Page number (default: 1) |
| limit | number | false | Items per page (default: 20) |
| language | string | false | Content language (ja/en) |

**Create Event (Authenticated)**
```
POST /api/events
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| title_ja | string | true | Event title in Japanese |
| title_en | string | true | Event title in English |
| description_ja | string | true | Event description in Japanese |
| description_en | string | true | Event description in English |
| start_date | string | true | Event start date/time (ISO) |
| end_date | string | true | Event end date/time (ISO) |
| venue_name | string | true | Venue name |
| venue_address | string | true | Venue address |
| city | string | true | City name |
| category | string | true | Event category |
| price | number | false | Event price (0 for free) |
| contact_email | string | false | Organizer contact email |
| website | string | false | Event website URL |
| image_url | string | false | Event image URL |

### 4.3 Scraping APIs

**Trigger Web Scraping**
```
POST /api/admin/scrape-events
```

Headers:
| Header Name | Value | Description |
|-------------|--------|-------------|
| Authorization | Bearer {admin_token} | Admin authentication |

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|-------------|-------------|
| sources | array | false | Array of source websites to scrape |
| cities | array | false | Array of cities to focus on |
| categories | array | false | Array of categories to scrape |

## 5. Server Architecture Diagram

```mermaid
graph TD
    A[Client Requests] --> B[API Gateway]
    B --> C[Authentication Layer]
    C --> D[Business Logic Layer]
    D --> E[Data Access Layer]
    E --> F[(PostgreSQL Database)]
    
    D --> G[External APIs]
    D --> H[File Storage Service]
    
    I[Background Jobs] --> J[Web Scraping Service]
    J --> K[External Websites]
    J --> F
    
    subgraph "Server Architecture"
        B
        C
        D
        E
    end
    
    subgraph "Data Layer"
        F
        H
    end
    
    subgraph "External Services"
        G
        K
    end
```

## 6. Data Model

### 6.1 Data Model Definition

```mermaid
erDiagram
    USERS ||--o{ EVENTS : posts
    USERS ||--o{ FAVORITES : favorites
    EVENTS }o--|| CATEGORIES : belongs_to
    EVENTS }o--|| CITIES : located_in
    EVENTS ||--o{ EVENT_IMAGES : has
    EVENTS ||--o{ EVENT_TRANSLATIONS : translates

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string name
        string preferred_language
        boolean is_verified
        timestamp created_at
        timestamp updated_at
    }
    
    EVENTS {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        uuid city_id FK
        string title
        text description
        timestamp start_date
        timestamp end_date
        string venue_name
        string venue_address
        decimal price
        string contact_email
        string website
        string status
        boolean is_featured
        timestamp created_at
        timestamp updated_at
    }
    
    EVENT_TRANSLATIONS {
        uuid id PK
        uuid event_id FK
        string language_code
        string title
        text description
        timestamp created_at
    }
    
    CATEGORIES {
        uuid id PK
        string name_ja
        string name_en
        string slug
        string color
        integer sort_order
    }
    
    CITIES {
        uuid id PK
        string name_ja
        string name_en
        string prefecture_ja
        string prefecture_en
        decimal latitude
        decimal longitude
        string timezone
    }
    
    FAVORITES {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        timestamp created_at
    }
    
    EVENT_IMAGES {
        uuid id PK
        uuid event_id FK
        string image_url
        boolean is_primary
        integer sort_order
        timestamp created_at
    }
```

### 6.2 Data Definition Language

**Users Table**
```sql
-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    preferred_language VARCHAR(2) DEFAULT 'ja' CHECK (preferred_language IN ('ja', 'en')),
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

**Events Table**
```sql
-- Create events table
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id),
    city_id UUID REFERENCES cities(id),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    venue_name VARCHAR(255) NOT NULL,
    venue_address TEXT NOT NULL,
    price DECIMAL(10,2) DEFAULT 0,
    contact_email VARCHAR(255),
    website VARCHAR(255),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    is_featured BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_events_user_id ON events(user_id);
CREATE INDEX idx_events_category_id ON events(category_id);
CREATE INDEX idx_events_city_id ON events(city_id);
CREATE INDEX idx_events_start_date ON events(start_date);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_is_featured ON events(is_featured);
```

**Categories Table**
```sql
-- Create categories table
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ja VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    color VARCHAR(7) DEFAULT '#4F46E5',
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert initial categories
INSERT INTO categories (name_ja, name_en, slug, color, sort_order) VALUES
('音楽', 'Music', 'music', '#FF6B6B', 1),
('スポーツ', 'Sports', 'sports', '#4ECDC4', 2),
('アート', 'Art', 'art', '#45B7D1', 3),
('フード', 'Food', 'food', '#F9CA24', 4),
('カルチャー', 'Culture', 'culture', '#6C5CE7', 5),
('ビジネス', 'Business', 'business', '#A29BFE', 6),
('テクノロジー', 'Technology', 'technology', '#00B894', 7),
('ファミリー', 'Family', 'family', '#FD79A8', 8);
```

**Cities Table**
```sql
-- Create cities table
CREATE TABLE cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ja VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    prefecture_ja VARCHAR(100) NOT NULL,
    prefecture_en VARCHAR(100) NOT NULL,
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    timezone VARCHAR(50) DEFAULT 'Asia/Tokyo',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_cities_name_ja ON cities(name_ja);
CREATE INDEX idx_cities_name_en ON cities(name_en);
CREATE INDEX idx_cities_prefecture ON cities(prefecture_ja, prefecture_en);
```

**Row Level Security (RLS) Policies**
```sql
-- Enable RLS on tables
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

-- Events policies
CREATE POLICY "Public events are viewable by everyone" ON events
    FOR SELECT USING (status = 'active' AND end_date > NOW());

CREATE POLICY "Users can insert their own events" ON events
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own events" ON events
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own events" ON events
    FOR DELETE USING (auth.uid() = user_id);

-- Favorites policies
CREATE POLICY "Users can manage their own favorites" ON favorites
    FOR ALL USING (auth.uid() = user_id);
```

**Grant Permissions**
```sql
-- Grant basic read access to anon role
GRANT SELECT ON categories TO anon;
GRANT SELECT ON cities TO anon;
GRANT SELECT ON events TO anon;

-- Grant full access to authenticated role
GRANT ALL PRIVILEGES ON users TO authenticated;
GRANT ALL PRIVILEGES ON events TO authenticated;
GRANT ALL PRIVILEGES ON favorites TO authenticated;
GRANT ALL PRIVILEGES ON event_images TO authenticated;
GRANT ALL PRIVILEGES ON event_translations TO authenticated;
```