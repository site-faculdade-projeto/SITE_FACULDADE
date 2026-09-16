export const ADMIN_CHAT_OPEN_EVENT = 'admin-chat:open';

export const openAdminChat = (admin) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ADMIN_CHAT_OPEN_EVENT, {
    detail: admin || {}
  }));
};
