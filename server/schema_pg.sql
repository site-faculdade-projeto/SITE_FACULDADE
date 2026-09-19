CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  cpf CHAR(11) UNIQUE NULL,
  role VARCHAR(255) DEFAULT 'cliente',
  gender VARCHAR(255) DEFAULT 'nao_informar',
  birth_date DATE,
  phone VARCHAR(20),
  newsletter_optin BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS addresses (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  street VARCHAR(255) NOT NULL,
  number VARCHAR(20) NOT NULL,
  complement VARCHAR(100),
  neighborhood VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state CHAR(2) NOT NULL,
  zip_code VARCHAR(10) NOT NULL,
  country VARCHAR(50) DEFAULT 'Brasil',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS user_sessions (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  session_token VARCHAR(255) NOT NULL,
  device_type VARCHAR(50),
  browser VARCHAR(100),
  os VARCHAR(100),
  ip_address VARCHAR(45),
  last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  image_path VARCHAR(255) NULL,
  display_shape VARCHAR(20) DEFAULT 'round',
  display_svg_path VARCHAR(255) NULL,
  image_fit_mode VARCHAR(20) DEFAULT 'contain',
  display_size INT DEFAULT 84,
  display_width INT DEFAULT 84,
  display_height INT DEFAULT 84,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS banners (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NOT NULL,
  mobile_image VARCHAR(500),
  active BOOLEAN DEFAULT true,
  gradient VARCHAR(255),
  bg_gradient VARCHAR(255),
  link_type VARCHAR(20),
  link_value VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS brands (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INT,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  description_style TEXT NULL,
  content_sections TEXT NULL,
  brand VARCHAR(120),
  brand_id INT,
  supplier_id INT,
  price DECIMAL(10, 2) NOT NULL,
  promotional_price DECIMAL(10, 2),
  stock INT DEFAULT 0,
  low_stock_alert_threshold INT NULL DEFAULT NULL,
  sku VARCHAR(50) UNIQUE,
  is_active BOOLEAN DEFAULT true,
  virtual_try_on_enabled BOOLEAN DEFAULT true,
  virtual_try_on_target VARCHAR(30) DEFAULT 'auto',
  virtual_try_on_custom_calibration BOOLEAN DEFAULT false,
  virtual_try_on_calibration TEXT NULL,
  color_display_shape VARCHAR(20) DEFAULT 'round',
  color_display_svg_path VARCHAR(255) NULL,
  color_image_fit VARCHAR(20) DEFAULT 'cover',
  card_color_swatch_size INT DEFAULT 32,
  copy_image_path VARCHAR(255) NULL,
  show_description BOOLEAN DEFAULT true,
  show_details BOOLEAN DEFAULT true,
  show_copy_image BOOLEAN DEFAULT true,
  palette_name VARCHAR(255) NULL,
  palette_case_style VARCHAR(20) DEFAULT 'classic',
  show_palette_color_names BOOLEAN DEFAULT true,
  palette_preview_rows INT DEFAULT 2,
  palette_preview_columns INT DEFAULT 5,
  palette_colors JSONB NULL,
  palette_lid_text_size VARCHAR(10) DEFAULT 'lg',
  palette_lid_text_font VARCHAR(255) DEFAULT 'sans',
  palette_lid_text_color VARCHAR(30) NULL,
  palette_lid_trim_enabled BOOLEAN DEFAULT false,
  palette_lid_trim_color VARCHAR(30) NULL,
  palette_lid_trim_width INT DEFAULT 4,
  palette_colors_gap INT DEFAULT 20,
  palette_padding INT DEFAULT 24,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
) ;

CREATE TABLE IF NOT EXISTS product_images (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  thumb_path VARCHAR(255),
  alt_text VARCHAR(255),
  is_main BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS product_videos (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL,
  video_url VARCHAR(500) NOT NULL,
  floating_preview_enabled BOOLEAN DEFAULT false,
  preview_duration_seconds INT DEFAULT 5,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS product_color_options (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  color_hex VARCHAR(20) NULL,
  price DECIMAL(10, 2) NULL,
  promotional_price DECIMAL(10, 2) NULL,
  stock INT DEFAULT 0,
  low_stock_alert_threshold INT NULL DEFAULT NULL,
  sku VARCHAR(50) NULL,
  bling_product_id BIGINT NULL,
  olist_product_id BIGINT NULL,
  image_path VARCHAR(255) NULL,
  linked_image_path VARCHAR(255) NULL,
  thumb_path VARCHAR(255) NULL,
  alt_text VARCHAR(255) NULL,
  display_shape VARCHAR(20) DEFAULT 'round',
  display_svg_path VARCHAR(255) NULL,
  image_fit VARCHAR(20) DEFAULT 'cover',
  texture_preprocess_enabled BOOLEAN DEFAULT false,
  texture_remove_lighting_enabled BOOLEAN DEFAULT false,
  texture_uniform_brightness_enabled BOOLEAN DEFAULT false,
  texture_opacity INT DEFAULT 100,
  texture_intensity INT DEFAULT 100,
  sort_order INT DEFAULT 0,
  is_text_only BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS carts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  cart_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT DEFAULT 1,
  price_snapshot DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  address_id INT,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(255) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (address_id) REFERENCES addresses(id)
) ;

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT,
  color_option_id INT NULL,
  color_name VARCHAR(120) NULL,
  color_hex VARCHAR(20) NULL,
  color_image VARCHAR(255) NULL,
  quantity INT NOT NULL,
  price_snapshot DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (color_option_id) REFERENCES product_color_options(id) ON DELETE SET NULL
) ;

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL,
  payment_method VARCHAR(255) NOT NULL,
  payment_status VARCHAR(255) DEFAULT 'pending',
  transaction_id VARCHAR(255),
  paid_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS antifraud_checks (
  id SERIAL PRIMARY KEY,
  order_id INT NULL,
  user_id INT NULL,
  ip_address VARCHAR(45) NULL,
  country_code VARCHAR(2) NULL,
  cpf VARCHAR(14) NULL,
  payment_token_hash CHAR(64) NULL,
  payment_method VARCHAR(50) NULL,
  amount DECIMAL(10, 2) NULL,
  status VARCHAR(255) NOT NULL,
  reasons JSONB NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ;

CREATE TABLE IF NOT EXISTS wishlists (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(255) DEFAULT 'editor',
  is_active BOOLEAN DEFAULT true,
  preferences JSONB DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS admin_access_control (
  admin_id INT NOT NULL PRIMARY KEY,
  screens_json TEXT NULL,
  functions_json TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS admin_sessions (
  id SERIAL PRIMARY KEY,
  admin_id INT NOT NULL,
  session_token VARCHAR(255) NOT NULL,
  device_type VARCHAR(50),
  browser VARCHAR(100),
  os VARCHAR(100),
  ip_address VARCHAR(45),
  revoked_at TIMESTAMP NULL,
  expires_at TIMESTAMP NOT NULL,
  last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
) ;

CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  user_id INT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(20),
  subject VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(255) DEFAULT 'NEW',
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ;

CREATE TABLE IF NOT EXISTS stock_alert_subscriptions (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL,
  product_color_option_id INT NULL,
  color_signature VARCHAR(160) NOT NULL DEFAULT '',
  product_name_snapshot VARCHAR(255) NOT NULL,
  color_name_snapshot VARCHAR(120) NULL,
  color_sku_snapshot VARCHAR(80) NULL,
  product_image_snapshot VARCHAR(255) NULL,
  product_price_snapshot DECIMAL(10, 2) NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  status VARCHAR(255) NOT NULL DEFAULT 'PENDING',
  notification_attempts INT NOT NULL DEFAULT 0,
  source_ip VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  notified_at TIMESTAMP NULL,
  last_error TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  admin_id INT,
  action VARCHAR(255) NOT NULL,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
) ;

CREATE TABLE IF NOT EXISTS search_trends (
  id SERIAL PRIMARY KEY,
  term VARCHAR(255) NOT NULL,
  count INT DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS site_settings (
  id SERIAL PRIMARY KEY,
  smtp_host VARCHAR(255),
  smtp_port INT,
  smtp_user VARCHAR(255),
  smtp_pass VARCHAR(255),
  smtp_secure BOOLEAN DEFAULT false,
  email_from VARCHAR(255),
  newsletter_smtp_host VARCHAR(255),
  newsletter_smtp_port INT,
  newsletter_smtp_user VARCHAR(255),
  newsletter_smtp_pass VARCHAR(255),
  newsletter_smtp_secure BOOLEAN DEFAULT false,
  newsletter_email_from VARCHAR(255),
  orders_smtp_host VARCHAR(255),
  orders_smtp_port INT,
  orders_smtp_user VARCHAR(255),
  orders_smtp_pass VARCHAR(255),
  orders_smtp_secure BOOLEAN DEFAULT false,
  orders_email_from VARCHAR(255),
  orders_notification_email VARCHAR(255),
  mp_public_key VARCHAR(255),
  mp_access_token VARCHAR(255),
  header_logo VARCHAR(500),
  header_background VARCHAR(500),
  nav_background VARCHAR(500),
  footer_logo VARCHAR(500),
  home_button_effects TEXT,
  search_bar_style TEXT,
  header_stars_effect TEXT,
  top_bar_items TEXT,
  nav_items TEXT,
  nav_hidden_ids TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS system_logs (
  id SERIAL PRIMARY KEY,
  action VARCHAR(120) NOT NULL,
  severity VARCHAR(255) NOT NULL DEFAULT 'info',
  source VARCHAR(120) NULL,
  actor_type VARCHAR(30) NULL,
  actor_id VARCHAR(120) NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  details JSONB NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS security_logs (
  id SERIAL PRIMARY KEY,
  action VARCHAR(120) NOT NULL,
  severity VARCHAR(255) NOT NULL DEFAULT 'warning',
  source VARCHAR(120) NULL,
  actor_type VARCHAR(30) NULL,
  actor_id VARCHAR(120) NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  details JSONB NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS admin_logs (
  id SERIAL PRIMARY KEY,
  admin_id INT NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NULL,
  entity_id VARCHAR(120) NULL,
  old_value JSONB NULL,
  new_value JSONB NULL,
  ip_address VARCHAR(45) NULL,
  details JSONB NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  event_name VARCHAR(120) NOT NULL,
  actor_type VARCHAR(30) NULL,
  actor_id VARCHAR(120) NULL,
  session_id VARCHAR(120) NULL,
  page VARCHAR(255) NULL,
  metadata JSONB NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;

CREATE TABLE IF NOT EXISTS performance_metrics (
  id BIGSERIAL PRIMARY KEY,
  metric_name VARCHAR(120) NOT NULL,
  route VARCHAR(255) NULL,
  method VARCHAR(10) NULL,
  duration_ms DECIMAL(10, 2) NULL,
  status_code INT NULL,
  metadata JSONB NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ;
