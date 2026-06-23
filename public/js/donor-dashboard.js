let token = localStorage.getItem('token') || null;
axios.defaults.headers.common['Authorization'] = token ? `Bearer ${token}` : '';

function logout() {
  localStorage.removeItem('token'); 
  location.href = 'login.html';
}

async function loadCampaigns() {
  try {
    console.log('Loading campaigns...');
    console.log('Token:', localStorage.getItem('token'));
    console.log('Authorization header:', axios.defaults.headers.common['Authorization']);
    const res = await axios.get('/api/campaigns');
    console.log('Campaigns response:', res.data);
    const container = document.getElementById('campaigns');
    container.innerHTML = '';

    if (res.data.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #666;">No campaigns available</p>';
      return;
    }

    for (const c of res.data) {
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
            <input id="amt_${c.id}" class="input" placeholder="Amount in ETH" style="flex:1">
            <button class="btn" onclick="donate(${c.id}, ${c.contract_campaign_id})">Donate Now</button>
          </div>
        `;
        container.appendChild(card);
      } catch (err) {
        console.error('Error loading campaign:', err);
      }
    }
  } catch (error) {
    console.error('Error loading campaigns:', error);
    document.getElementById('campaigns').innerHTML = '<p style="text-align: center; color: #dc3545;">Error loading campaigns</p>';
  }
}

async function donate(localCampaignId, contractCampaignId) {
  const button = event.target;
  const originalText = button.textContent;
  button.textContent = 'Processing...';
  button.disabled = true;

  try {
    // Step 1: Ensure Web3 is initialized
    console.log('Step 1: Initializing Web3...');
    if (!await window.app.ensureWeb3Initialized()) {
      throw new Error('Failed to initialize Web3. Please refresh the page and try again.');
    }

    // Step 2: Check wallet connection
    console.log('Step 2: Checking wallet connection...');
    if (!window.app.connected || !window.app.accounts || window.app.accounts.length === 0) {
      const connected = await connectWallet('connectBtn');
      if (!connected) {
        throw new Error('Please connect your wallet to proceed with the donation.');
      }
    }

    const acct = window.app.accounts[0];
    const amtEth = document.getElementById('amt_'+localCampaignId).value || '0.01';

    // Step 3: Validate amount
    console.log('Step 3: Validating donation amount...');
    if (!amtEth || isNaN(amtEth) || parseFloat(amtEth) <= 0) {
      throw new Error('Please enter a valid donation amount greater than 0.');
    }

    if (parseFloat(amtEth) < 0.001) {
      throw new Error('Minimum donation amount is 0.001 ETH.');
    }

    const valueWei = window.app.web3.utils.toWei(amtEth, 'ether');
    console.log('Donation amount:', amtEth, 'ETH (', valueWei, 'wei)');

    // Step 4: Check account balance
    console.log('Step 4: Checking account balance...');
    const balance = await window.app.web3.eth.getBalance(acct);
    const balanceEth = window.app.web3.utils.fromWei(balance, 'ether');

    if (parseFloat(balanceEth) < parseFloat(amtEth)) {
      throw new Error(`Insufficient balance. You have ${parseFloat(balanceEth).toFixed(4)} ETH but trying to donate ${amtEth} ETH.`);
    }

    // Step 5: Execute blockchain transaction
    console.log('Step 5: Executing blockchain transaction...');
    button.textContent = 'Confirming transaction...';

    const receipt = await window.app.contract.methods.donate(contractCampaignId).send({
      from: acct,
      value: valueWei
    });

    const txHash = receipt.transactionHash;
    console.log('Blockchain transaction successful:', txHash);

    // Step 6: Record donation in database
    console.log('Step 6: Recording donation in database...');
    button.textContent = 'Recording donation...';

    const recordResponse = await axios.post('/api/donations/record', {
      campaign_id: localCampaignId,
      donor_user_id: parseJwt(localStorage.getItem('token'))?.id || null,
      donor_eth_address: acct,
      transaction_hash: txHash,
      amount_wei: valueWei,
      public_name: true
    });

    // Step 7: Check for successful response
    if (recordResponse.status === 201) {
      button.textContent = 'Success!';
      alert('🎉 Donation completed successfully! Thank you for your generosity.');
      loadCampaigns();
      loadHistory();
    } else {
      throw new Error('Failed to record donation: ' + (recordResponse.data?.error || 'Unknown error'));
    }

  } catch (e) {
    console.error('Error during donation process:', e);

    // Provide specific error messages based on error type
    let userMessage = 'Donation failed. ';

    if (e.message.includes('User denied')) {
      userMessage += 'Transaction was cancelled by user.';
    } else if (e.message.includes('insufficient funds')) {
      userMessage += 'Insufficient funds for transaction fees.';
    } else if (e.message.includes('network')) {
      userMessage += 'Network error. Please check your connection and try again.';
    } else if (e.message.includes('MetaMask') || e.message.includes('wallet')) {
      userMessage += 'Wallet connection issue. Please reconnect your wallet.';
    } else if (e.response && e.response.data) {
      userMessage += e.response.data.error || 'Server error occurred.';
    } else {
      userMessage += e.message || 'Please try again or contact support if the issue persists.';
    }

    alert(userMessage);
    console.error('Full error details:', e);
  } finally {
    button.textContent = originalText;
    button.disabled = false;
  }
}

async function loadHistory() {
  try {
    if (!localStorage.getItem('token')) {
      document.getElementById('history').innerHTML = '<p style="text-align: center; color: #666;">Log in to see your history.</p>';
      return;
    }

    console.log('Loading donation history...');
    console.log('Token:', localStorage.getItem('token'));
    console.log('Authorization header:', axios.defaults.headers.common['Authorization']);
    const res = await axios.get('/api/donations/me');
    console.log('Donation history response:', res.data);
    const div = document.getElementById('history');

    if (!res.data.donations || res.data.donations.length === 0) {
      div.innerHTML = '<p style="text-align: center; color: #666;">No donations yet.</p>';
      return;
    }

    div.innerHTML = res.data.donations.map(d => `
      <div class="card" style="margin:8px 0;">
        <div class="row" style="justify-content:space-between">
          <div>
            <strong>${d.campaign_title}</strong><br/>
            <small>${new Date(d.created_at).toLocaleString()}</small>
          </div>
          <div>${(d.amount_wei/1e18).toFixed(4)} ETH</div>
        </div>
        <div class="row">
          <a class="btn secondary" href="/api/donations/receipt/${d.tx_hash}.pdf" target="_blank">Download Receipt</a>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading history:', error);
    document.getElementById('history').innerHTML = '<p style="text-align: center; color: #dc3545;">Error loading donation history</p>';
  }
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

async function connectWallet(buttonId) {
  return await window.app.connectWallet(buttonId);
}

// Check authentication and role
window.addEventListener('load', () => {
  const token = localStorage.getItem('token');
  if (!token) {
    location.href = 'login.html';
    return;
  }

  const user = parseJwt(token);
  if (!user || user.role !== 'donor') {
    location.href = 'login.html';
    return;
  }

  loadCampaigns();
  loadHistory();
});

// Refresh data on MetaMask account changes if connected
if (window.ethereum) {
  window.ethereum.on('accountsChanged', async (accounts) => {
    if (accounts.length > 0 && window.app.connected) {
      console.log('MetaMask account changed, refreshing donor dashboard data...');
      loadCampaigns();
      loadHistory();
    }
  });
}
