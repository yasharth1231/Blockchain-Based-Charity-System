let token = localStorage.getItem('token') || null;
axios.defaults.headers.common['Authorization'] = token ? `Bearer ${token}` : '';

function logout() {
  localStorage.removeItem('token'); 
  location.href = 'login.html';
}

function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) { return null; }
}

// Use the new Web3 initialization system
async function ensureWeb3Initialized() {
  try {
    await window.app.initializeWeb3();
    return true;
  } catch (error) {
    console.error('Web3 initialization failed:', error);
    alert(error.message || 'Web3 not initialized. Please refresh the page.');
    return false;
  }
}

async function connectWallet(buttonId) {
  return await window.app.connectWallet(buttonId);
}

async function createCampaign() {
  try {
    if (!await ensureWeb3Initialized()) return;
    
    if (!window.app.connected) { 
      await connectWallet('connectBtn');
    }
    
    const acct = window.app.accounts[0];
    const title = document.getElementById('c_title').value;
    const category = document.getElementById('c_category').value;
    const goalEth = document.getElementById('c_goal').value || '1';
    const desc = document.getElementById('c_desc').value;
    const fileInput = document.getElementById('c_image');
    let image_url = '';

    if (!title || !category || !goalEth || !desc) {
      alert('Please fill all required fields');
      return;
    }

    if (fileInput.files[0]) {
      const fd = new FormData();
      fd.append('file', fileInput.files[0]);
      const up = await axios.post('/api/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      image_url = up.data.url;
    }

    const goalWei = window.app.web3.utils.toWei(goalEth, 'ether');

    const tx = await window.app.contract.methods.createCampaign(goalWei).send({ from: acct });
    const campaignId = tx.events.CampaignCreated.returnValues.id;

    await axios.post('/api/campaigns', {
      contract_campaign_id: campaignId,
      title, category, description: desc,
      image_url, goal_wei: goalWei
    });

    alert('Campaign created successfully!');
    loadMyCampaigns();
    
    // Clear form
    document.getElementById('c_title').value = '';
    document.getElementById('c_category').value = '';
    document.getElementById('c_goal').value = '';
    document.getElementById('c_desc').value = '';
    document.getElementById('c_image').value = '';
    
  } catch (e) {
    console.error(e);
    alert('Creation failed: ' + (e.response?.data?.error || e.message || 'Unknown error'));
  }
}

async function loadMyCampaigns() {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      document.getElementById('my_campaigns').innerHTML = '<p style="text-align: center; color: #666;">Please login to view your campaigns</p>';
      return;
    }

    console.log('Loading my campaigns...');
    console.log('Token:', localStorage.getItem('token'));
    console.log('Authorization header:', axios.defaults.headers.common['Authorization']);
    const all = await axios.get('/api/campaigns');
    console.log('All campaigns response:', all.data);
    const me = parseJwt(token);
    if (!me) {
      document.getElementById('my_campaigns').innerHTML = '<p style="text-align: center; color: #666;">Invalid token</p>';
      return;
    }

    const mine = all.data.filter(c => c.owner_user_id === me.id);
    console.log('Filtered campaigns for user:', me.id, mine);
    const container = document.getElementById('my_campaigns');
    container.innerHTML = '';

    if (mine.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #666;">No campaigns found</p>';
      return;
    }

    for (const c of mine) {
      try {
        // Ensure Web3 is initialized before using contract
        if (!window.app.initialized) {
          await window.app.ensureWeb3Initialized();
        }
        const onchain = await window.app.contract.methods.campaigns(c.contract_campaign_id).call();
        const pct = Math.min(100, Math.floor((onchain.raisedWei * 100) / onchain.goalWei));
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <img src="${c.image_url || 'https://picsum.photos/seed/'+c.id+'/600/300'}" style="width:100%;height:150px;object-fit:cover;border-radius:12px;">
          <h3>${c.title}</h3>
          <div class="badge">${c.category || 'General'}</div>
          <p>Raised ${(onchain.raisedWei/1e18).toFixed(4)} / Goal ${(onchain.goalWei/1e18).toFixed(4)} ETH</p>
          <div class="progress"><div style="width:${pct}%"></div></div>
          <div class="row" style="margin-top:10px;">
            <button class="btn" onclick="toggleActive(${c.id}, ${c.active ? 0 : 1})">${c.active ? 'Deactivate' : 'Activate'}</button>
            <button class="btn secondary" onclick="shareCampaign(${c.id})">Share</button>
          </div>
        `;
        container.appendChild(card);
      } catch (err) {
        console.error('Error loading campaign:', err);
      }
    }
    populateCampaignDropdown();
  } catch (error) {
    console.error('Error loading campaigns:', error);
    document.getElementById('my_campaigns').innerHTML = '<p style="text-align: center; color: #dc3545;">Error loading campaigns</p>';
  }
}

async function toggleActive(id, active) {
  try {
    await axios.put('/api/campaigns/'+id, { active });
    loadMyCampaigns();
  } catch (error) {
    console.error('Error toggling campaign status:', error);
    alert('Failed to update campaign status');
  }
}

function shareCampaign(id) {
  alert(`Share campaign ${id} - implement sharing functionality`);
}

async function loadCampaignTransactions() {
  const campaignId = document.getElementById('transaction_campaign_select').value;
  if (!campaignId) {
    document.getElementById('transactions_list').innerHTML = '<p style="text-align: center; color: #666;">Select a campaign to view transactions</p>';
    document.getElementById('transaction_summary').style.display = 'none';
    return;
  }

  try {
    const response = await axios.get(`/api/donations/campaign/${campaignId}/transactions`);
    const { campaign, transactions, summary } = response.data;
    
    document.getElementById('total_transactions').textContent = summary.total_transactions;
    document.getElementById('total_amount').textContent = (parseFloat(summary.total_amount_wei) / 1e18).toFixed(4);
    document.getElementById('avg_amount').textContent = (parseFloat(summary.avg_amount_wei) / 1e18).toFixed(4);
    document.getElementById('transaction_summary').style.display = 'block';

    const container = document.getElementById('transactions_list');
    if (transactions.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #666;">No transactions found for this campaign</p>';
      return;
    }

    let html = `
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <thead>
            <tr style="background: #f8f9fa;">
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;">Date</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;">User</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;">Address</th>
              <th style="padding: 10px; text-align: right; border-bottom: 2px solid #dee2e6;">Amount (ETH)</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #dee2e6;">Transaction</th>
            </tr>
          </thead>
          <tbody>
    `;

    transactions.forEach(tx => {
      const date = new Date(tx.transaction_date).toLocaleDateString();
      const user = tx.user_name || 'Anonymous';
      const amount = (parseFloat(tx.amount_wei) / 1e18).toFixed(4);
      const shortAddress = tx.user_address.substring(0, 6) + '...' + tx.user_address.substring(38);
      const shortHash = tx.transaction_hash.substring(0, 10) + '...';
      
      html += `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #dee2e6;">${date}</td>
          <td style="padding: 10px; border-bottom: 1px solid #dee2e6;">${user}</td>
          <td style="padding: 10px; border-bottom: 1px solid #dee2e6; font-family: monospace; font-size: 0.9em;">${shortAddress}</td>
          <td style="padding: 10px; border-bottom: 1px solid #dee2e6; text-align: right; font-weight: bold;">${amount}</td>
          <td style="padding: 10px; border-bottom: 1px solid #dee2e6;">
            <a href="https://etherscan.io/tx/${tx.transaction_hash}" target="_blank" style="color: #007bff; text-decoration: none;">
              ${shortHash}
            </a>
          </td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;
  } catch (error) {
    console.error('Error loading transactions:', error);
    document.getElementById('transactions_list').innerHTML = '<p style="text-align: center; color: #dc3545;">Error loading transactions</p>';
  }
}

function populateCampaignDropdown() {
  const select = document.getElementById('transaction_campaign_select');
  select.innerHTML = '<option value="">Select a campaign to view transactions</option>';
}

window.addEventListener('load', () => {
  if (localStorage.getItem('token')) {
    loadMyCampaigns();
  }
});

// Refresh data on MetaMask account changes if connected
if (window.ethereum) {
  window.ethereum.on('accountsChanged', async (accounts) => {
    if (accounts.length > 0 && window.app.connected) {
      console.log('MetaMask account changed, refreshing NPO dashboard data...');
      loadMyCampaigns();
    }
  });
}
