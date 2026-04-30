-- users table - stores all three role types
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'attendee' CHECK (role IN ('attendee', 'organiser', 'admin')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- simple categories for filtering events on the homepage
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

-- main events table
-- status starts as pending until an admin approves it
-- lat/lng are optional and used by the leaflet map on the detail page
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  date TIMESTAMP NOT NULL,
  location VARCHAR(255),
  category_id INT REFERENCES categories(id),
  image_url VARCHAR(500),
  organiser_id INT REFERENCES users(id) ON DELETE CASCADE,
  capacity INT NOT NULL,
  base_price DECIMAL(10,2) DEFAULT 0,
  current_price DECIMAL(10,2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  lat DECIMAL(9,6),
  lng DECIMAL(9,6),
  created_at TIMESTAMP DEFAULT NOW()
);

-- tickets are created when someone books and pays
-- stripe_session_id is set when a paid booking starts checkout
-- payment_status is 'pending' until stripe confirms, then 'paid'
CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  event_id INT REFERENCES events(id) ON DELETE CASCADE,
  quantity INT DEFAULT 1,
  total_paid DECIMAL(10,2),
  payment_status VARCHAR(20) DEFAULT 'pending',
  stripe_session_id VARCHAR(255),
  qr_code TEXT,
  booked_at TIMESTAMP DEFAULT NOW()
);

-- reviews can only be left after attending (will validate this in the controller)
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  event_id INT REFERENCES events(id) ON DELETE CASCADE,
  rating INT CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- stores price snapshots over time so we can show the price graph
-- this is for the dynamic pricing engine feature
CREATE TABLE IF NOT EXISTS price_history (
  id SERIAL PRIMARY KEY,
  event_id INT REFERENCES events(id) ON DELETE CASCADE,
  price DECIMAL(10,2),
  capacity_percent DECIMAL(5,2),
  recorded_at TIMESTAMP DEFAULT NOW()
);

-- if event is full users can join the waitlist
CREATE TABLE IF NOT EXISTS waitlist (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  event_id INT REFERENCES events(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT NOW()
);

-- snapshot of simulated bookings made against ticketmaster events
-- kept separate from the tickets table since these arent real platform events
CREATE TABLE IF NOT EXISTS external_bookings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  external_event_id VARCHAR(255),
  event_title VARCHAR(500),
  event_date TIMESTAMPTZ,
  event_location TEXT,
  quantity INTEGER,
  total_paid DECIMAL(10,2),
  booking_ref VARCHAR(255),
  qr_code TEXT,
  booked_at TIMESTAMPTZ DEFAULT NOW()
);

-- default categories so the dropdown isnt empty
INSERT INTO categories (name) VALUES
  ('Music'),
  ('Sports'),
  ('Tech'),
  ('Food & Drink'),
  ('Arts'),
  ('Networking'),
  ('Comedy'),
  ('Other')
ON CONFLICT DO NOTHING;
