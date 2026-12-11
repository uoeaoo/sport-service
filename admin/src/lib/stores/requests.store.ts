import { writable } from 'svelte/store';
import { requestsService } from '../services/requests.service';

export const requestsUnread = writable(0);

export async function refreshRequestsUnread(): Promise<void> {
  try {
    const { unread } = await requestsService.unread();
    requestsUnread.set(unread);
  } catch {
    // нет доступа или сеть — бейдж просто не показываем
  }
}
