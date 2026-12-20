import type { NotificationPreferences, User } from '@/types';
import { http } from '../http';

export const usersApi = {
  async updateProfile(input: { name: string; email: string }): Promise<User> {
    const { data } = await http.patch<User>('/users/me', input);
    return data;
  },

  async updateNotifications(notifications: NotificationPreferences): Promise<User> {
    const { data } = await http.patch<User>('/users/me/notifications', { notifications });
    return data;
  },
};
