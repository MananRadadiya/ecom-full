import apiClient from '@/lib/apiClient';

class SettingsService {
  getPublicSettings() {
    return apiClient.get('/settings/public');
  }
}

export default new SettingsService();
