-- VIGAS Personal website — MySQL schema.
-- The app creates these tables by itself on first start; this file is only needed
-- if you prefer to create them by hand (GoDaddy → Hosted Database → Import SQL).

CREATE TABLE IF NOT EXISTS site_content (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  data LONGTEXT NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  updated_by VARCHAR(255) NULL
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS admin_users (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS site_images (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  mime VARCHAR(40) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);
