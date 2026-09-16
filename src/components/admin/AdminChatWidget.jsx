import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { ArrowLeft, Maximize2, Minimize2, Send, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/context/AuthContext';
import { ADMIN_CHAT_OPEN_EVENT } from '@/lib/adminChat';

const CHAT_POLL_INTERVAL_MS = 10000;
const CHAT_TYPING_POLL_INTERVAL_MS = 4000;
const CHAT_TYPING_HEARTBEAT_MS = 4000;
const CHAT_EMOJIS = ['😀', '😁', '😂', '🤣', '😊', '😍', '😘', '😉', '😏', '😈', '🤭', '🤤', '😜', '😎', '🥵', '😮‍💨', '🫦', '👄', '😭', '😡', '👍', '👏', '🙏', '❤️', '🔥', '💋', '👅', '🍑', '🍆', '💦', '🍒', '🍌', '🛏️', '🎉', '✨', '💄'];

const formatChatTimestamp = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';

  const now = new Date();
  const sameDay = parsed.toDateString() === now.toDateString();
  if (sameDay) {
    return parsed.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  return parsed.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

const buildAdminFallback = (adminId, detail = {}) => ({
  id: Number(adminId),
  name: detail?.name || 'Administrador',
  email: detail?.email || '',
  role: detail?.role || '',
  isOnline: Boolean(detail?.isOnline),
  lastActiveAt: detail?.lastActiveAt || null
});

const isEmojiOnlyMessage = (value) => {
  const normalizedValue = String(value || '').trim();
  if (!normalizedValue) return false;

  const plainText = normalizedValue.replace(/\s+/g, '');
  return /^\p{Extended_Pictographic}+$/u.test(plainText);
};

const getMessageStatusLabel = (message, isOwnMessage) => {
  if (!isOwnMessage) return '';
  return message?.readAt ? 'Visualizada' : 'Enviada';
};

const getAdminPresence = (admin = {}) => {
  if (admin?.isOnline) {
    return {
      dotClassName: 'bg-emerald-500',
      textClassName: 'text-emerald-600 dark:text-emerald-400',
      label: 'Online'
    };
  }

  return {
    dotClassName: 'bg-gray-300 dark:bg-gray-600',
    textClassName: 'text-gray-500 dark:text-gray-400',
    label: 'Offline'
  };
};

const getTypingIndicator = () => ({
  dotClassName: 'bg-emerald-500 animate-pulse',
  textClassName: 'text-emerald-600 dark:text-emerald-400',
  label: 'Digitando...'
});

const AdminChatWidget = () => {
  const { adminUser } = useAuth();
  const { toast } = useToast();
  const isSuperAdmin = adminUser?.role === 'superadmin';
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [jumpMessageToScreen, setJumpMessageToScreen] = useState(false);
  const [isSelectedAdminTyping, setIsSelectedAdminTyping] = useState(false);
  const [pendingDeleteAdmin, setPendingDeleteAdmin] = useState(null);
  const messagesEndRef = useRef(null);
  const unreadMapRef = useRef(new Map());
  const selectedAdminRef = useRef(null);
  const typingHeartbeatRef = useRef(null);
  const typingStateRef = useRef({ recipientId: null, isTyping: false });

  const scrollMessagesToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, []);

  useEffect(() => {
    selectedAdminRef.current = selectedAdmin;
  }, [selectedAdmin]);

  useEffect(() => {
    scrollMessagesToBottom();
  }, [messages, scrollMessagesToBottom]);

  const reportTypingStatus = useCallback(async (recipientAdminId, isTyping) => {
    if (!recipientAdminId) return;
    try {
      await axios.post('/api/admin/chat/typing', {
        recipientAdminId,
        isTyping
      });
    } catch (error) {
      console.error('Erro ao atualizar status de digitação do chat admin:', error);
    }
  }, []);

  const stopTypingHeartbeat = useCallback(() => {
    if (typingHeartbeatRef.current) {
      window.clearInterval(typingHeartbeatRef.current);
      typingHeartbeatRef.current = null;
    }
  }, []);

  const stopTypingForRecipient = useCallback(async (recipientAdminId) => {
    const activeRecipientId = Number(recipientAdminId || typingStateRef.current.recipientId);
    stopTypingHeartbeat();

    if (!activeRecipientId || !typingStateRef.current.isTyping) {
      typingStateRef.current = { recipientId: null, isTyping: false };
      return;
    }

    typingStateRef.current = { recipientId: null, isTyping: false };
    await reportTypingStatus(activeRecipientId, false);
  }, [reportTypingStatus, stopTypingHeartbeat]);

  const openConversation = useCallback(async (admin, options = {}) => {
    if (!admin?.id) return;
    const normalizedAdmin = {
      id: Number(admin.id),
      name: admin.name || 'Administrador',
      email: admin.email || '',
      role: admin.role || '',
      isOnline: Boolean(admin.isOnline),
      lastActiveAt: admin.lastActiveAt || null
    };

    setIsOpen(true);
    setSelectedAdmin(normalizedAdmin);
    setLoadingMessages(!options.silent);

    try {
      const response = await axios.get(`/api/admin/chat/messages/${normalizedAdmin.id}`);
      const nextAdmin = response.data?.admin
        ? {
            id: Number(response.data.admin.id),
            name: response.data.admin.name || normalizedAdmin.name,
            email: response.data.admin.email || normalizedAdmin.email,
            role: response.data.admin.role || normalizedAdmin.role,
            isOnline: Boolean(response.data.admin.isOnline),
            lastActiveAt: response.data.admin.lastActiveAt || null
          }
        : normalizedAdmin;
      setSelectedAdmin(nextAdmin);
      setMessages(Array.isArray(response.data?.messages) ? response.data.messages : []);
      setConversations((prev) => prev.map((conversation) => (
        String(conversation?.admin?.id) === String(nextAdmin.id)
          ? { ...conversation, unreadCount: 0 }
          : conversation
      )));
      unreadMapRef.current.set(String(nextAdmin.id), 0);
    } catch (error) {
      console.error('Erro ao abrir conversa do chat admin:', error);
      if (options.silent) return;
      toast({
        title: 'Erro',
        description: error?.response?.data?.message || 'Não foi possível abrir a conversa.',
        variant: 'destructive'
      });
    } finally {
      setLoadingMessages(false);
    }
  }, [toast]);

  const fetchConversations = useCallback(async ({ silent = false, autoOpenIncoming = true } = {}) => {
    if (!adminUser?.id) return;
    if (!silent) setLoadingConversations(true);

    try {
      const response = await axios.get('/api/admin/chat/conversations');
      const nextConversations = Array.isArray(response.data?.conversations) ? response.data.conversations : [];
      setConversations(nextConversations);

      const nextUnreadMap = new Map();
      let incomingConversation = null;

      nextConversations.forEach((conversation) => {
        const adminId = String(conversation?.admin?.id || '');
        const unreadCount = Number(conversation?.unreadCount || 0);
        nextUnreadMap.set(adminId, unreadCount);
        const previousUnread = unreadMapRef.current.get(adminId) || 0;
        if (
          autoOpenIncoming &&
          unreadCount > previousUnread &&
          !incomingConversation &&
          Number(conversation?.lastMessage?.senderId) === Number(conversation?.admin?.id) &&
          Boolean(conversation?.lastMessage?.shouldPopOnRecipient)
        ) {
          incomingConversation = conversation;
        }
      });

      unreadMapRef.current = nextUnreadMap;

      if (incomingConversation) {
        setIsOpen(true);
        await openConversation(incomingConversation.admin, { silent: true });
        return;
      }

      if (selectedAdminRef.current?.id) {
        const selectedConversation = nextConversations.find((conversation) => (
          Number(conversation?.admin?.id) === Number(selectedAdminRef.current?.id)
        ));
        if (selectedConversation?.admin) {
          setSelectedAdmin((prev) => ({
            ...(prev || {}),
            ...selectedConversation.admin
          }));
        }
      }
    } catch (error) {
      console.error('Erro ao buscar conversas do chat admin:', error);
    } finally {
      if (!silent) setLoadingConversations(false);
    }
  }, [adminUser?.id, openConversation, toast]);

  useEffect(() => {
    if (!adminUser?.id) return undefined;

    fetchConversations();

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      fetchConversations({ silent: true });
      if (isOpen && selectedAdminRef.current?.id) {
        openConversation(selectedAdminRef.current, { silent: true });
      }
    }, CHAT_POLL_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [adminUser?.id, fetchConversations, isOpen, openConversation]);

  useEffect(() => {
    if (!isOpen || !adminUser?.id) return;
    fetchConversations({ silent: true, autoOpenIncoming: false });
    if (selectedAdminRef.current?.id) {
      openConversation(selectedAdminRef.current, { silent: true });
    }
  }, [adminUser?.id, fetchConversations, isOpen, openConversation]);

  useEffect(() => {
    if (!isOpen || !selectedAdmin?.id || !adminUser?.id) {
      setIsSelectedAdminTyping(false);
      return undefined;
    }

    let cancelled = false;

    const fetchTypingStatus = async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

      try {
        const response = await axios.get(`/api/admin/chat/typing/${selectedAdmin.id}`);
        if (!cancelled) {
          setIsSelectedAdminTyping(Boolean(response.data?.isTyping));
        }
      } catch (error) {
        console.error('Erro ao buscar status de digitação do chat admin:', error);
      }
    };

    fetchTypingStatus();
    const intervalId = window.setInterval(fetchTypingStatus, CHAT_TYPING_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      setIsSelectedAdminTyping(false);
    };
  }, [adminUser?.id, isOpen, selectedAdmin?.id]);

  const hasTypingDraft = useMemo(() => Boolean(String(messageText || '').trim()), [messageText]);

  useEffect(() => {
    const recipientAdminId = Number(selectedAdmin?.id || 0);
    const shouldBroadcastTyping = Boolean(isOpen && recipientAdminId && hasTypingDraft);

    if (!shouldBroadcastTyping) {
      const previousRecipientId = typingStateRef.current.recipientId;
      if (previousRecipientId) {
        stopTypingForRecipient(previousRecipientId);
      } else {
        stopTypingHeartbeat();
      }
      return undefined;
    }

    const previousRecipientId = typingStateRef.current.recipientId;
    if (previousRecipientId && previousRecipientId !== recipientAdminId) {
      stopTypingForRecipient(previousRecipientId);
    }

    const sendTypingHeartbeat = async () => {
      await reportTypingStatus(recipientAdminId, true);
      typingStateRef.current = { recipientId: recipientAdminId, isTyping: true };
    };

    sendTypingHeartbeat();
    stopTypingHeartbeat();
    typingHeartbeatRef.current = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      sendTypingHeartbeat();
    }, CHAT_TYPING_HEARTBEAT_MS);

    return () => {
      stopTypingHeartbeat();
    };
  }, [hasTypingDraft, isOpen, reportTypingStatus, selectedAdmin?.id, stopTypingForRecipient, stopTypingHeartbeat]);

  useEffect(() => () => {
    stopTypingHeartbeat();
  }, [stopTypingHeartbeat]);

  useEffect(() => {
    const handleOpenChat = async (event) => {
      const detail = event?.detail || {};
      const requestedAdminId = Number(detail?.id || detail?.adminId);
      if (!Number.isInteger(requestedAdminId) || requestedAdminId <= 0) return;

      const existingConversation = conversations.find((conversation) => (
        Number(conversation?.admin?.id) === requestedAdminId
      ));

      await openConversation(existingConversation?.admin || buildAdminFallback(requestedAdminId, detail));
    };

    window.addEventListener(ADMIN_CHAT_OPEN_EVENT, handleOpenChat);
    return () => window.removeEventListener(ADMIN_CHAT_OPEN_EVENT, handleOpenChat);
  }, [conversations, openConversation]);

  const unreadTotal = useMemo(
    () => conversations.reduce((total, conversation) => total + Number(conversation?.unreadCount || 0), 0),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const normalizedSearch = String(searchTerm || '').trim().toLowerCase();
    if (!normalizedSearch) return conversations;
    return conversations.filter((conversation) => {
      const admin = conversation?.admin || {};
      return [admin.name, admin.email, admin.role]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));
    });
  }, [conversations, searchTerm]);

  const handleCloseChat = () => {
    stopTypingForRecipient(selectedAdminRef.current?.id);
    setIsOpen(false);
    setIsMaximized(false);
    setPendingDeleteAdmin(null);
    setSearchTerm('');
    setIsEmojiPickerOpen(false);
  };

  const handleAppendEmoji = (emoji) => {
    setMessageText((prev) => `${prev || ''}${emoji}`);
    setIsEmojiPickerOpen(false);
  };

  const handleSendMessage = async () => {
    if (!selectedAdmin?.id || sendingMessage) return;
    const normalizedMessageText = String(messageText || '').trim();
    if (!normalizedMessageText) return;

    setSendingMessage(true);
    try {
      await stopTypingForRecipient(selectedAdmin.id);
      const response = await axios.post('/api/admin/chat/messages', {
        recipientAdminId: selectedAdmin.id,
        messageText: normalizedMessageText,
        shouldPopOnRecipient: jumpMessageToScreen
      });
      if (response.data?.message) {
        setMessages((prev) => [...prev, response.data.message]);
      }
      setMessageText('');
      setIsEmojiPickerOpen(false);
      await fetchConversations({ silent: true, autoOpenIncoming: false });
    } catch (error) {
      console.error('Erro ao enviar mensagem no chat admin:', error);
      toast({
        title: 'Erro',
        description: error?.response?.data?.message || 'Não foi possível enviar a mensagem.',
        variant: 'destructive'
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleDeleteConversation = async (admin) => {
    if (!admin?.id) return;
    setPendingDeleteAdmin(admin);
  };

  const confirmDeleteConversation = async (scope = 'self') => {
    if (!pendingDeleteAdmin?.id) return;

    try {
      const response = await axios.delete(`/api/admin/chat/messages/${pendingDeleteAdmin.id}`, {
        data: { scope }
      });

      setConversations((prev) => prev.map((conversation) => (
        Number(conversation?.admin?.id) === Number(pendingDeleteAdmin.id)
          ? { ...conversation, lastMessage: null, unreadCount: 0 }
          : conversation
      )));

      if (Number(selectedAdminRef.current?.id) === Number(pendingDeleteAdmin.id)) {
        setMessages([]);
        setSelectedAdmin(null);
        setIsEmojiPickerOpen(false);
      }

      await fetchConversations({ silent: true, autoOpenIncoming: false });
      setPendingDeleteAdmin(null);

      toast({
        title: 'Conversa excluída',
        description: response.data?.message || 'O histórico desta conversa foi removido.'
      });
    } catch (error) {
      console.error('Erro ao excluir conversa do chat admin:', error);
      toast({
        title: 'Erro',
        description: error?.response?.data?.message || 'Não foi possível excluir a conversa.',
        variant: 'destructive'
      });
    }
  };

  if (!adminUser?.id) return null;

  const selectedAdminPresence = selectedAdmin ? getAdminPresence(selectedAdmin) : null;
  const selectedAdminStatus = isSelectedAdminTyping ? getTypingIndicator() : selectedAdminPresence;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`fixed bottom-3 right-3 z-50 inline-flex h-[4.75rem] w-[4.75rem] items-center justify-center text-white transition hover:scale-105 ${unreadTotal > 0 ? 'animate-bounce' : ''}`}
        title="Abrir chat entre administradores"
      >
        {unreadTotal > 0 ? (
          <>
            <span className="absolute inset-1 rounded-[1.6rem] bg-emerald-400/30 blur-md animate-pulse" />
            <span className="absolute inset-2 rounded-[1.4rem] border border-emerald-300/70 animate-ping" />
          </>
        ) : null}
        <svg
          viewBox="0 0 128 128"
          aria-hidden="true"
          className={`relative h-full w-full drop-shadow-[0_12px_24px_rgba(34,197,94,0.35)] ${unreadTotal > 0 ? 'animate-pulse' : ''}`}
        >
          <defs>
            <linearGradient id="admin-chat-top-gloss" x1="64" y1="18" x2="64" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#82D3FF" />
              <stop offset="1" stopColor="#82D3FF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            fill="#10C257"
            d="M28 22C19.72 22 13 28.72 13 37v37c0 8.28 6.72 15 15 15h19v18c0 1.14 1.28 1.82 2.23 1.18L77 89h23c8.28 0 15-6.72 15-15V37c0-8.28-6.72-15-15-15H28Z"
          />
          <path
            fill="url(#admin-chat-top-gloss)"
            d="M24 35c4-10 15.76-17 29.09-17h21.82C88.24 18 100 25 104 35c2.16 5.39 2.77 11.07 1.83 17.04-1.54-3.85-4.07-7.51-7.59-10.99C91.2 34.09 81.36 30.6 70.55 30.6H57.45c-10.81 0-20.65 3.49-27.69 10.45-3.52 3.48-6.05 7.14-7.59 10.99C21.23 46.07 21.84 40.39 24 35Z"
            opacity="0.95"
          />
          <path
            d="M40 64c6.5 9.2 14.5 13.8 24 13.8S81.5 73.2 88 64"
            fill="none"
            stroke="#F4F4F4"
            strokeLinecap="round"
            strokeWidth="8"
          />
        </svg>
        {unreadTotal > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-h-[1.35rem] min-w-[1.35rem] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
            {unreadTotal > 99 ? '99+' : unreadTotal}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
          <div className={`pointer-events-auto flex flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl transition-all duration-300 dark:border-gray-800 dark:bg-gray-900 ${
            isMaximized
              ? 'h-[min(92vh,56rem)] w-[min(96vw,80rem)]'
              : 'h-[34rem] w-full max-w-md'
          }`}>
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
            <div className="min-w-0">
              <h3 className="truncate text-xl font-black tracking-tight text-gray-900 dark:text-gray-100 md:text-2xl">
                {selectedAdmin ? selectedAdmin.name : 'Chat entre administradores'}
              </h3>
              {selectedAdminStatus ? (
                <div className={`mt-1 flex items-center gap-2 text-xs font-bold ${selectedAdminStatus.textClassName}`}>
                  <span className={`h-2.5 w-2.5 rounded-full ${selectedAdminStatus.dotClassName}`} />
                  <span className="truncate">{selectedAdminStatus.label}</span>
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {selectedAdmin ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedAdmin(null);
                    setIsEmojiPickerOpen(false);
                  }}
                  title="Voltar para conversas"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsMaximized((prev) => !prev)}
                title={isMaximized ? 'Restaurar tamanho do chat' : 'Maximizar chat'}
              >
                {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleCloseChat} title="Fechar chat">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {!selectedAdmin ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar administrador..."
                  className="rounded-2xl"
                />
              </div>
              <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
                {loadingConversations ? (
                  <div className="px-3 py-8 text-center text-sm text-gray-500 dark:text-gray-400">Carregando conversas...</div>
                ) : filteredConversations.length === 0 ? (
                  <div className="px-3 py-8 text-center text-sm text-gray-500 dark:text-gray-400">Nenhum administrador encontrado.</div>
                ) : (
                  <div className="space-y-2">
                    {filteredConversations.map((conversation) => {
                      const admin = conversation?.admin || {};
                      const lastMessage = conversation?.lastMessage;
                      const unreadCount = Number(conversation?.unreadCount || 0);
                      const adminPresence = getAdminPresence(admin);
                      return (
                        <div
                          key={admin.id}
                          className="flex items-start gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/30"
                        >
                          <button
                            type="button"
                            onClick={() => openConversation(admin)}
                            className="flex min-w-0 flex-1 items-start gap-3 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-base font-black text-gray-900 dark:text-gray-100">{admin.name}</span>
                                {unreadCount > 0 ? (
                                  <span className="inline-flex items-center rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                                    {unreadCount}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <div className="ml-auto flex shrink-0 items-center gap-3">
                              <div className={`inline-flex items-center gap-2 text-[11px] font-bold ${adminPresence.textClassName}`}>
                                <span className={`h-2.5 w-2.5 rounded-full ${adminPresence.dotClassName}`} />
                                <span className="truncate">{adminPresence.label}</span>
                              </div>
                              <span className="shrink-0 pt-0.5 text-[11px] font-semibold text-gray-400 dark:text-gray-500">
                                {formatChatTimestamp(lastMessage?.createdAt)}
                              </span>
                            </div>
                          </button>
                          {lastMessage ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteConversation(admin)}
                              className="shrink-0 rounded-xl p-2 text-red-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                              title={`Excluir conversa com ${admin.name || 'administrador'}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto bg-gray-50/70 px-4 py-4 dark:bg-gray-950/60">
                {loadingMessages ? (
                  <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">Carregando mensagens...</div>
                ) : messages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
                    Nenhuma mensagem ainda. Envie a primeira para iniciar a conversa.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((message) => {
                      const isOwnMessage = Number(message?.senderId) === Number(adminUser?.id);
                      const emojiOnlyMessage = isEmojiOnlyMessage(message?.messageText);
                      const messageStatusLabel = getMessageStatusLabel(message, isOwnMessage);
                      return (
                        <div key={message.id} className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                            isOwnMessage
                              ? 'bg-emerald-600 text-white'
                              : 'border border-gray-200 bg-white text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100'
                          }`}>
                            <p className={`whitespace-pre-wrap break-words ${emojiOnlyMessage ? 'text-4xl leading-none md:text-5xl' : 'text-base font-medium leading-relaxed md:text-[1.05rem]'}`}>
                              {message.messageText}
                            </p>
                            <div className={`mt-2 flex items-center justify-end gap-2 text-[11px] font-semibold ${
                              isOwnMessage ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'
                            }`}>
                              <span>{formatChatTimestamp(message.createdAt)}</span>
                              {messageStatusLabel ? <span>{messageStatusLabel}</span> : null}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
                <label className="mb-3 flex items-center gap-3 text-sm font-semibold text-gray-700 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={jumpMessageToScreen}
                    onChange={(event) => setJumpMessageToScreen(event.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                  />
                  <span>Saltar mensagem na tela</span>
                </label>
                <div className="relative">
                  {isEmojiPickerOpen ? (
                    <div className="absolute bottom-full left-0 mb-2 w-full rounded-[1.75rem] border border-gray-200 bg-white/95 p-3 shadow-2xl backdrop-blur dark:border-gray-700 dark:bg-gray-950/95">
                      <div className="grid grid-cols-5 gap-2">
                        {CHAT_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleAppendEmoji(emoji)}
                            className="flex h-12 items-center justify-center rounded-2xl bg-gradient-to-br from-white to-indigo-50 text-2xl shadow-sm transition hover:-translate-y-0.5 hover:from-theme-primary/10 hover:to-fuchsia-100 dark:from-gray-900 dark:to-gray-800 dark:hover:from-theme-primary/20 dark:hover:to-indigo-950"
                            title={`Inserir ${emoji}`}
                          >
                            <span>{emoji}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEmojiPickerOpen((prev) => !prev)}
                      className={`inline-flex h-12 items-center justify-center rounded-2xl border px-4 text-sm font-black shadow-sm transition ${
                        isEmojiPickerOpen
                          ? 'border-emerald-300 bg-gradient-to-r from-emerald-100 via-lime-50 to-emerald-50 text-emerald-700 shadow-emerald-200/70 dark:border-emerald-700 dark:from-emerald-950/70 dark:via-emerald-900/40 dark:to-lime-950/40 dark:text-emerald-300'
                          : 'border-gray-200 bg-gradient-to-r from-white via-indigo-50 to-fuchsia-50 text-gray-700 hover:-translate-y-0.5 hover:border-theme-primary/30 hover:text-theme-primary dark:border-gray-700 dark:from-gray-900 dark:via-gray-900 dark:to-indigo-950/40 dark:text-gray-200'
                      }`}
                      title="Adicionar emoji"
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
                        <circle cx="12" cy="12" r="9" fill="#FACC15" stroke="#EAB308" strokeWidth="1.4" />
                        <circle cx="9" cy="10" r="1.1" fill="#854D0E" />
                        <circle cx="15" cy="10" r="1.1" fill="#854D0E" />
                        <path d="M8.5 14.25c.9 1.2 2.08 1.8 3.5 1.8s2.6-.6 3.5-1.8" fill="none" stroke="#854D0E" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    </button>
                    <textarea
                      value={messageText}
                      onChange={(event) => setMessageText(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder="Digite uma mensagem"
                      rows={1}
                      className="h-12 min-h-[3rem] flex-1 resize-none overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-base font-semibold text-gray-900 outline-none transition focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    />
                    <Button
                      type="button"
                      onClick={handleSendMessage}
                      disabled={sendingMessage || !String(messageText || '').trim()}
                      className="h-12 rounded-2xl bg-emerald-600 px-4 text-white hover:bg-emerald-700"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
          </div>
        </div>
      ) : null}
      {pendingDeleteAdmin ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md space-y-6 rounded-3xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 dark:bg-gray-900">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir conversa?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteAdmin(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-2xl border border-red-100 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
              <p className="text-sm leading-relaxed text-red-700 dark:text-red-200">
                Você está prestes a excluir a conversa com "{pendingDeleteAdmin.name || 'Administrador'}".
              </p>
              <p className="mt-2 text-xs leading-relaxed text-red-600/90 dark:text-red-300">
                {isSuperAdmin
                  ? 'Como super admin, você pode excluir somente para você ou apagar para os dois participantes.'
                  : 'Esta exclusão removerá a conversa somente da sua visualização.'}
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDeleteAdmin(null)}
                className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => confirmDeleteConversation('self')}
                className="inline-flex h-10 items-center justify-center rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
              >
                Excluir para mim
              </button>
              {isSuperAdmin ? (
                <button
                  type="button"
                  onClick={() => confirmDeleteConversation('both')}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-red-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-black dark:bg-red-800 dark:hover:bg-red-700"
                >
                  Excluir para os dois
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default AdminChatWidget;
