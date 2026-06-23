-- Create database (run this manually if needed): CREATE DATABASE charity_app;
-- Users: donors and NPOs
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  role ENUM('donor','npo','admin') NOT NULL DEFAULT 'donor',
  eth_address VARCHAR(66) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Campaign metadata (off-chain info)
CREATE TABLE IF NOT EXISTS campaigns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contract_campaign_id INT NOT NULL,
  owner_user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(80),
  description TEXT,
  image_url VARCHAR(255),
  goal_wei DECIMAL(36,0) NOT NULL,
  active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_user_id) REFERENCES users(id)
);

-- Donations (off-chain record of on-chain tx)
CREATE TABLE IF NOT EXISTS donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  campaign_id INT NOT NULL,
  donor_user_id INT NULL,
  donor_eth_address VARCHAR(66) NOT NULL,
  transaction_hash VARCHAR(80) UNIQUE NOT NULL,
  amount_wei DECIMAL(36,0) NOT NULL,
  status ENUM('pending','success','failed') DEFAULT 'success',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  public_name TINYINT(1) DEFAULT 0,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
  FOREIGN KEY (donor_user_id) REFERENCES users(id)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_campaigns_owner ON campaigns(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_donations_campaign ON donations(campaign_id);
CREATE INDEX IF NOT EXISTS idx_donations_donor ON donations(donor_user_id);
CREATE INDEX IF NOT EXISTS idx_donations_tx_hash ON donations(transaction_hash);
