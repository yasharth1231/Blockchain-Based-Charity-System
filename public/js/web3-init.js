window.app = {
  web3: null,
  accounts: [],
  contract: null,
  artifact: null,
  connected: false,
  initialized: false,
  initializationPromise: null
};

// Create a promise-based initialization system
window.app.initializeWeb3 = async function() {
  if (window.app.initialized) {
    return window.app.web3;
  }

  if (window.app.initializationPromise) {
    return window.app.initializationPromise;
  }

  window.app.initializationPromise = new Promise(async (resolve, reject) => {
    try {
      console.log('Initializing Web3...');

      // Check if Web3 is available
      if (typeof Web3 === 'undefined') {
        throw new Error('Web3 library not loaded. Please check your internet connection and refresh the page.');
      }

      // Check if MetaMask is available
      if (!window.ethereum) {
        throw new Error('MetaMask not found. Please install MetaMask extension and refresh the page.');
      }

      // Initialize Web3 with MetaMask provider
      window.app.web3 = new Web3(window.ethereum);

      // Get the current network ID
      const netId = await window.app.web3.eth.net.getId();
      console.log('Connected to network:', netId);

      // Load contract artifact
      const res = await fetch('/build/contracts/CharityDonation.json');
      if (!res.ok) {
        throw new Error('Contract artifact not found. Please ensure the smart contract is compiled and deployed.');
      }

      const artifact = await res.json();
      window.app.artifact = artifact;

      // Check if contract is deployed on this network
      const deployed = artifact.networks[netId];
      if (!deployed) {
        throw new Error(`Contract not deployed on network ${netId}. Please switch to the correct network or redeploy the contract.`);
      }

      // Initialize contract
      window.app.contract = new window.app.web3.eth.Contract(artifact.abi, deployed.address);
      console.log('Contract initialized at:', deployed.address);

      // Get accounts with better error handling
      try {
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        window.app.accounts = await window.app.web3.eth.getAccounts();
        window.app.connected = true;
        console.log('Accounts loaded:', window.app.accounts);
      } catch (accountError) {
        console.warn('Could not get accounts:', accountError);
        window.app.connected = false;
        throw new Error('Failed to connect to MetaMask. Please check your wallet connection and try again.');
      }

      window.app.initialized = true;
      resolve(window.app.web3);

    } catch (error) {
      console.error('Web3 initialization failed:', error);
      window.app.initializationError = error.message;
      window.app.initialized = false;
      window.app.initializationPromise = null;
      reject(error);
    }
  });

  return window.app.initializationPromise;
};

// Enhanced connectWallet function
async function connectWallet(buttonId) {
  try {
    await window.app.initializeWeb3();
    
    if (buttonId) {
      const btn = document.getElementById(buttonId);
      if (btn) {
        btn.textContent = 'Wallet Connected';
        btn.disabled = true;
      }
    }
    
    return true;
  } catch (error) {
    console.error('Wallet connection failed:', error);
    alert(error.message || 'Failed to connect wallet');
    return false;
  }
}

// Ensure Web3 is initialized before using
async function ensureWeb3Initialized() {
  try {
    await window.app.initializeWeb3();
    return true;
  } catch (error) {
    console.error('Web3 initialization failed:', error);
    return false;
  }
}

// Attach to window.app for access from other scripts
window.app.ensureWeb3Initialized = ensureWeb3Initialized;

// Auto-initialize on page load
window.addEventListener('load', async () => {
  try {
    await window.app.initializeWeb3();
    console.log('Web3 auto-initialized successfully');
  } catch (error) {
    console.warn('Web3 auto-initialization failed:', error.message);
    // Don't alert here - let user-triggered actions handle it
  }
});

// Handle MetaMask account changes
if (window.ethereum) {
  window.ethereum.on('accountsChanged', async (accounts) => {
    console.log('MetaMask accounts changed:', accounts);
    if (accounts.length > 0) {
      window.app.accounts = accounts;
      window.app.connected = true;
    } else {
      window.app.accounts = [];
      window.app.connected = false;
    }
  });

  window.ethereum.on('chainChanged', (chainId) => {
    console.log('MetaMask network changed:', chainId);
    // Reset initialization and reload
    window.app.initialized = false;
    window.app.initializationPromise = null;
    window.location.reload();
  });
}

// Legacy functions for backward compatibility
async function loadContract() {
  // This is now handled by initializeWeb3
  if (!window.app.initialized) {
    await window.app.initializeWeb3();
  }
}
