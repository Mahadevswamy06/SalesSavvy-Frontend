// Cookie-only API client. The JWT is HttpOnly and is never read by JavaScript.
const PRIMARY_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:9090/api';
const FALLBACK_BASE_URL = '/api';
async function request(endpoint, options = {}) {
 const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...options.headers };
 if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
 const config = { ...options, headers, credentials: 'include' };
 const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
 const urls = [...new Set([`${PRIMARY_BASE_URL}${path}`, `${FALLBACK_BASE_URL}${path}`])];
 let lastError = null;
 for (const url of urls) {
  try {
   const response = await fetch(url, config);
   const type = response.headers.get('content-type') || '';
   let data = null;
   if (type.includes('application/json')) { try { data = await response.json(); } catch {} }
   else { const raw = await response.text(); try { data = JSON.parse(raw); } catch { data = raw; } }
   if (!response.ok) { const error = new Error((data && (data.error || data.message)) || `Request failed with status ${response.status} (${response.statusText})`); error.status = response.status; error.data = data; throw error; }
   return data;
  } catch (error) { lastError = error; if (error.status) throw error; }
 }
 throw lastError || new Error('Network error: Unable to connect to the backend');
}
export const apiClient = {
 request,
 get: (endpoint, options = {}) => request(endpoint, { ...options, method: 'GET' }),
 post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
 put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) }),
 delete: (endpoint, body, options = {}) => request(endpoint, { ...options, method: 'DELETE', body: body === undefined ? undefined : JSON.stringify(body) }),
};
export default apiClient;