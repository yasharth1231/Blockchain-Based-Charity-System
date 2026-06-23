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

async function signup() {
  try {
    const name = document.getElementById('su_name').value;
    const email = document.getElementById('su_email').value;
    const password = document.getElementById('su_password').value;
    const eth = document.getElementById('su_eth').value;

    if (!name || !email || !password || !eth) {
      alert('Please fill all fields');
      return;
    }

    await axios.post('/api/auth/register', { 
      name, 
      email, 
      password, 
      role: 'donor', 
      eth_address: eth 
    });
    
    alert('Registered successfully! Please login.');
    document.getElementById('su_name').value = '';
    document.getElementById('su_email').value = '';
    document.getElementById('su_password').value = '';
    document.getElementById('su_eth').value = '';
    
  } catch (e) {
    console.error(e);
    alert('Registration failed: ' + (e.response?.data?.error || 'Unknown error'));
  }
}

async function login() {
  try {
    const email = document.getElementById('li_email').value;
    const password = document.getElementById('li_password').value;

    if (!email || !password) {
      alert('Please fill all fields');
      return;
    }

    const res = await axios.post('/api/auth/login', { email, password });
    const user = parseJwt(res.data.token);
    
    if (user.role !== 'donor') {
      alert('This account is registered as ' + user.role + ', not donor');
      return;
    }

    localStorage.setItem('token', res.data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
    
    alert('Logged in successfully!');
    location.href = 'donor-dashboard.html';
    
  } catch (e) {
    console.error(e);
    alert('Login failed: ' + (e.response?.data?.error || 'Unknown error'));
  }
}

// Check if already logged in as donor
window.addEventListener('load', () => {
  const token = localStorage.getItem('token');
  if (token) {
    const user = parseJwt(token);
    if (user && user.role === 'donor') {
      location.href = 'donor-dashboard.html';
    }
  }
});
