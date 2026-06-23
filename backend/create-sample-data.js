import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

async function createSampleData() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'your password',
    database: 'charity_app'
  });

  try {
    console.log('Checking for existing NPO users...');

    // First, check if there are any users (NPOs) in the database
    const [users] = await connection.execute('SELECT id, role FROM users WHERE role = "npo" LIMIT 1');

    let npoId;

    if (users.length === 0) {
      console.log('No NPO users found. Creating a sample NPO user first...');

      // Hash the password
      const hashedPassword = await bcrypt.hash('password123', 10);

      // Create a sample NPO user
      const [userResult] = await connection.execute(
        'INSERT INTO users (name, email, password_hash, role, eth_address) VALUES (?, ?, ?, ?, ?)',
        ['Sample Charity', 'sample@charity.org', hashedPassword, 'npo', '0x742d35Cc6634C0532925a3b844Bc454e4438f44e']
      );

      npoId = userResult.insertId;
      console.log('Created sample NPO user with ID:', npoId);
    } else {
      npoId = users[0].id;
      console.log('Using existing NPO user with ID:', npoId);
    }

    // Check if campaigns already exist
    const [existingCampaigns] = await connection.execute('SELECT COUNT(*) as count FROM campaigns');
    if (existingCampaigns[0].count > 0) {
      console.log('Campaigns already exist in the database. Skipping sample campaign creation.');
      return;
    }

    console.log('Creating sample campaigns...');

    // Create sample campaigns
    const campaigns = [
      {
        contract_campaign_id: 1,
        owner_user_id: npoId,
        title: 'Help Build a School in Rural Area',
        category: 'Education',
        description: 'We are raising funds to build a primary school in a rural community that lacks educational facilities. Your donation will help provide education to 200+ children.',
        goal_wei: '10000000000000000000', // 10 ETH
        active: 1
      },
      {
        contract_campaign_id: 2,
        owner_user_id: npoId,
        title: 'Medical Supplies for Local Clinic',
        category: 'Healthcare',
        description: 'Support our local clinic by helping us purchase essential medical supplies and equipment. Every donation counts towards saving lives.',
        goal_wei: '5000000000000000000', // 5 ETH
        active: 1
      },
      {
        contract_campaign_id: 3,
        owner_user_id: npoId,
        title: 'Clean Water Project',
        category: 'Environment',
        description: 'Installing water purification systems in communities without access to clean drinking water. Help us provide safe water to 500 families.',
        goal_wei: '15000000000000000000', // 15 ETH
        active: 1
      }
    ];

    for (const campaign of campaigns) {
      await connection.execute(
        'INSERT INTO campaigns (contract_campaign_id, owner_user_id, title, category, description, goal_wei, active) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [campaign.contract_campaign_id, campaign.owner_user_id, campaign.title, campaign.category, campaign.description, campaign.goal_wei, campaign.active]
      );
      console.log('Created campaign:', campaign.title);
    }

    console.log('Sample campaigns created successfully!');

    // Also create a sample donor user for testing
    const [donorUsers] = await connection.execute('SELECT id FROM users WHERE role = "donor" LIMIT 1');
    if (donorUsers.length === 0) {
      console.log('Creating a sample donor user...');
      const donorHashedPassword = await bcrypt.hash('donor123', 10);

      await connection.execute(
        'INSERT INTO users (name, email, password_hash, role, eth_address) VALUES (?, ?, ?, ?, ?)',
        ['Sample Donor', 'donor@example.com', donorHashedPassword, 'donor', '0x1234567890123456789012345678901234567890']
      );
      console.log('Created sample donor user');
    }

  } catch (error) {
    console.error('Error creating sample data:', error);
  } finally {
    await connection.end();
  }
}

createSampleData();
