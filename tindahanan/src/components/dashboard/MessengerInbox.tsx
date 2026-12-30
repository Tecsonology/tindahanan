
import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  Search,
  Send,
  RefreshCw,
  Loader2,
  User,
  Inbox,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "./DashboardStoreContext";

interface Conversation {
  id: string;
  store_id: string;
  page_id: string;
  sender_psid: string;
  customer_name: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
  status: "open" | "closed";
}

interface MessengerMessage {
  id: string;
  conversation_id: string;
  message_text: string | null;
  attachments: unknown[];
  direction: "incoming" | "outgoing";
  message_timestamp: string | null;
  created_at: string;
}

export default function MessengerInbox() {
  const { selectedStore } = useDashboardStore();
  const storeId = selectedStore?.id;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);

  const [messages, setMessages] = useState<MessengerMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");

  const messageEndRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);

  const canManageMessenger =
    selectedStore?.role === "owner" ||
    selectedStore?.role === "admin";

  // Load conversations belonging to the selected store.
  const loadConversations = useCallback(async () => {
    if (!storeId || !canManageMessenger) {
      setConversations([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("messenger_conversations")
        .select(
          "id, store_id, page_id, sender_psid, customer_name, last_message, last_message_at, unread_count, status"
        )
        .eq("store_id", storeId)
        .order("last_message_at", { ascending: false });

      if (queryError) throw queryError;

      const rows = (data || []) as Conversation[];

      setConversations(rows);

      setSelectedConversation((current) => {
        if (!current) return null;

        return rows.find((item) => item.id === current.id) || null;
      });
    } catch (err) {
      console.error("Messenger conversations error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load conversations."
      );
    } finally {
      setLoading(false);
    }
  }, [storeId, canManageMessenger]);

  // Load messages for the selected conversation.
  const loadMessages = useCallback(async (conversationId: string) => {
    setMessagesLoading(true);

    try {
      const { data, error: queryError } = await supabase
        .from("messenger_messages")
        .select(
          "id, conversation_id, message_text, attachments, direction, message_timestamp, created_at"
        )
        .eq("conversation_id", conversationId)
        .order("message_timestamp", { ascending: true })
        .order("created_at", { ascending: true });

      if (queryError) throw queryError;

      setMessages((data || []) as MessengerMessage[]);
    } catch (err) {
      console.error("Messenger messages error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load messages."
      );
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // Mark the selected conversation as read.
  const markAsRead = useCallback(async (conversationId: string) => {
    const conversation = conversations.find(
      (item) => item.id === conversationId
    );

    if (!conversation || conversation.unread_count <= 0) return;

    const { error: updateError } = await supabase
      .from("messenger_conversations")
      .update({ unread_count: 0 })
      .eq("id", conversationId);

    if (updateError) {
      console.error("Unable to mark conversation as read:", updateError);
      return;
    }

    setConversations((current) =>
      current.map((item) =>
        item.id === conversationId
          ? { ...item, unread_count: 0 }
          : item
      )
    );

    setSelectedConversation((current) =>
      current?.id === conversationId
        ? { ...current, unread_count: 0 }
        : current
    );
  }, [conversations]);

  // Select a conversation.
  const handleSelectConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setMessages([]);
    setDraft("");
    setError("");

    await loadMessages(conversation.id);
    await markAsRead(conversation.id);
  };

  // Send a reply through the secure Supabase Edge Function.
  const handleSendMessage = async () => {
    const messageText = draft.trim();
    const conversation = selectedConversation;

    if (!messageText || !conversation || sendingRef.current) {
      return;
    }

    if (messageText.length > 2000) {
      setError("Messages cannot exceed 2,000 characters.");
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setError("");

    try {
      const { data, error: invokeError } =
        await supabase.functions.invoke("meta-send-message", {
          body: {
            conversation_id: conversation.id,
            message: messageText,
          },
        });

      if (invokeError) {
        let errorMessage = invokeError.message;

        const context = (invokeError as any).context;

        if (context && typeof context.json === "function") {
          try {
            const responseData = await context.clone().json();

            if (responseData?.error) {
              errorMessage = responseData.error;
            }
          } catch {
            // Keep the original invocation error.
          }
        }

        throw new Error(errorMessage);
      }

      if (!data?.success) {
        throw new Error(
          data?.error || "Unable to send Messenger reply."
        );
      }

      // Clear the composer only after Meta confirms success.
      setDraft("");

      // Refresh the conversation and its message history.
      await Promise.all([
        loadMessages(conversation.id),
        loadConversations(),
      ]);
    } catch (err) {
      console.error("Messenger send error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to send Messenger reply."
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  // Handle Enter to send, Shift + Enter for a new line.
  const handleComposerKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void handleSendMessage();
    }
  };

  // Initial load and selected-store changes.
  useEffect(() => {
    setSelectedConversation(null);
    setMessages([]);
    setConversations([]);
    setDraft("");
    setError("");

    loadConversations();
  }, [storeId, loadConversations]);

  // Subscribe to incoming messages and conversation changes.
  useEffect(() => {
    if (!storeId || !canManageMessenger) return;

    const channel = supabase
      .channel(`messenger-inbox-${storeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messenger_messages",
        },
        (payload) => {
          const changed = (
            payload.new || payload.old
          ) as Partial<MessengerMessage>;

          if (
            changed.conversation_id &&
            changed.conversation_id === selectedConversation?.id
          ) {
            loadMessages(selectedConversation.id);
          }

          loadConversations();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messenger_conversations",
          filter: `store_id=eq.${storeId}`,
        },
        () => {
          loadConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    storeId,
    canManageMessenger,
    selectedConversation?.id,
    loadConversations,
    loadMessages,
  ]);

  // Scroll to the latest message.
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const filteredConversations = conversations.filter((conversation) => {
    const term = search.toLowerCase();

    return (
      (conversation.customer_name || "")
        .toLowerCase()
        .includes(term) ||
      conversation.sender_psid.toLowerCase().includes(term) ||
      (conversation.last_message || "")
        .toLowerCase()
        .includes(term)
    );
  });

  const totalUnread = conversations.reduce(
    (total, item) => total + item.unread_count,
    0
  );

  const formatTime = (value: string | null) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (!canManageMessenger) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <p className="text-sm text-gray-500">
          Only store owners and admins can access the Messenger inbox.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
      {/* Inbox header */}
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-11 h-11 rounded-xl bg-green-100 flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-green-700" />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              Messenger Inbox
            </h2>
            <p className="text-xs text-gray-500">
              Customer conversations for {selectedStore?.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">
            {conversations.length} conversations
          </span>

          {totalUnread > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
              {totalUnread} unread
            </span>
          )}

          <button
            type="button"
            onClick={loadConversations}
            disabled={loading}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
            title="Refresh inbox"
          >
            <RefreshCw
              className={`w-4 h-4 text-gray-600 ${
                loading ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {error && (
        <div className="m-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Inbox layout */}
      <div className="grid grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)] min-h-[560px]">
        {/* Conversation list */}
        <div className="border-r border-gray-100 flex flex-col min-w-0">
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[560px]">
            {loading ? (
              <div className="p-8 flex flex-col items-center text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin mb-2" />
                <p className="text-sm">Loading conversations...</p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <Inbox className="w-9 h-9 text-gray-300 mx-auto mb-3" />
                <p className="font-medium text-gray-700 text-sm">
                  No conversations found
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  New Messenger messages will appear here.
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const active =
                  selectedConversation?.id === conversation.id;

                return (
                  <button
                    type="button"
                    key={conversation.id}
                    onClick={() =>
                      handleSelectConversation(conversation)
                    }
                    className={`w-full text-left p-4 border-b border-gray-100 transition ${
                      active
                        ? "bg-green-50"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                        <User className="w-5 h-5 text-gray-500" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                          <p className="font-semibold text-sm text-gray-900 truncate">
                            {conversation.customer_name ||
                              `Customer ${conversation.sender_psid.slice(-6)}`}
                          </p>

                          {conversation.unread_count > 0 && (
                            <span className="w-2 h-2 rounded-full bg-blue-600 mt-1 shrink-0" />
                          )}
                        </div>

                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {conversation.last_message ||
                            "Attachment or other message"}
                        </p>

                        <p className="text-[10px] text-gray-400 mt-2">
                          {formatTime(conversation.last_message_at)}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat panel */}
        <div className="flex flex-col min-w-0 min-h-[560px]">
          {!selectedConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                <MessageCircle className="w-8 h-8 text-gray-400" />
              </div>

              <h3 className="font-semibold text-gray-800">
                Your Messenger conversations
              </h3>

              <p className="text-sm text-gray-500 mt-2 max-w-xs">
                Select a customer conversation to view its message history.
              </p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-600" />
                </div>

                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">
                    {selectedConversation.customer_name ||
                      `Customer ${selectedConversation.sender_psid.slice(-6)}`}
                  </p>

                  <p className="text-xs text-gray-500">
                    Facebook Messenger
                  </p>
                </div>

                <div className="ml-auto">
                  <span className="text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full capitalize">
                    {selectedConversation.status}
                  </span>
                </div>
              </div>

              {/* Message history */}
              <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[460px] bg-gray-50">
                {messagesLoading ? (
                  <div className="flex justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-gray-400 py-8">
                    No messages in this conversation.
                  </p>
                ) : (
                  messages.map((message) => {
                    const outgoing = message.direction === "outgoing";

                    return (
                      <div
                        key={message.id}
                        className={`flex ${
                          outgoing ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                            outgoing
                              ? "bg-green-700 text-white rounded-br-sm"
                              : "bg-white text-gray-800 border border-gray-100 rounded-bl-sm"
                          }`}
                        >
                          {message.message_text && (
                            <p className="text-sm whitespace-pre-wrap break-words">
                              {message.message_text}
                            </p>
                          )}

                          {Array.isArray(message.attachments) &&
                            message.attachments.length > 0 && (
                              <p className="text-xs mt-1 opacity-75">
                                {message.attachments.length} attachment(s)
                              </p>
                            )}

                          <p
                            className={`text-[10px] mt-2 ${
                              outgoing
                                ? "text-green-100"
                                : "text-gray-400"
                            }`}
                          >
                            {formatTime(
                              message.message_timestamp ||
                                message.created_at
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={messageEndRef} />
              </div>

              {/* Working message composer */}
              <form
                className="p-4 border-t border-gray-100 bg-white"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSendMessage();
                }}
              >
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder="Write a reply..."
                    rows={2}
                    maxLength={2000}
                    disabled={sending}
                    className="flex-1 resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 disabled:bg-gray-100"
                  />

                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="h-11 w-11 shrink-0 rounded-xl bg-green-700 text-white flex items-center justify-center hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    title="Send message"
                  >
                    {sending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="flex justify-between items-center mt-2">
                  <p className="text-[11px] text-gray-400">
                    Enter to send · Shift + Enter for a new line
                  </p>

                  <p
                    className={`text-[11px] ${
                      draft.length >= 1900
                        ? "text-red-500"
                        : "text-gray-400"
                    }`}
                  >
                    {draft.length}/2000
                  </p>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
