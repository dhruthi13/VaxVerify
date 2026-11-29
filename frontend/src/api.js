const API_BASE = '/api';

function getAuthHeaders() {
  const token = localStorage.getItem('vaxverify_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {})
    }
  });

  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || data.message || `Request failed with status ${res.status}`);
      err.data = data;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`);
  }
  return res;
}

export const api = {
  // Auth
  login: (username, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  }),
  getMe: () => request('/auth/me'),

  // Dashboard
  getStats: () => request('/dashboard/stats'),

  // Certificates
  getCertificates: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/certificates${query ? `?${query}` : ''}`);
  },
  getCertificate: (certId) => request(`/certificates/${certId}`),
  issueCertificate: (payload) => request('/certificates/issue', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),
  revokeCertificate: (certId, reason) => request(`/certificates/${certId}/revoke`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  }),
  getPdfUrl: (certId) => `${API_BASE}/certificates/${certId}/pdf`,
  getQrUrl: (certId) => `${API_BASE}/certificates/${certId}/qr`,

  // Verification
  verify: (data) => request('/verify', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  // Verification History
  getVerifications: (limit = 100) => request(`/verifications?limit=${limit}`),

  // Crypto Playground / Tamper Audit
  auditTamper: (data) => request('/crypto/audit-tamper', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  // Key Management
  getKeys: () => request('/keys'),
  rotateKey: () => request('/keys/rotate', {
    method: 'POST'
  })
};

