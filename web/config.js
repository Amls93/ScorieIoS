// WebApp iOS configuration (edit before build if needed)
// You can override these values via localStorage keys:
// - api_base_url
// - safe_recall

const defaultApiBaseUrl = 'http://YOUR_API_SERVER';
const defaultSafeRecall = '90.3';

window.AppConfig = {
    apiBaseUrl: localStorage.getItem('api_base_url') || defaultApiBaseUrl,
    safeRecall: localStorage.getItem('safe_recall') || defaultSafeRecall
};
