
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import "./Messages.css";

function Messages({ user, initialContact, onContactHandled }) {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [editingMessage, setEditingMessage] = useState(null);
  const [editText, setEditText] = useState("");

  const handledContact = useRef("");

  function getList(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
  }

  function getOtherParticipant(conversation) {
    if (conversation.other_user) return conversation.other_user;
    if (conversation.recipient) return conversation.recipient;

    if (Array.isArray(conversation.participants)) {
      return conversation.participants.find(
        (person) => person.id !== user?.id
      );
    }

    return null;
  }

  function getConversationName(conversation) {
    const person = getOtherParticipant(conversation);

    return (
      person?.username ||
      person?.email ||
      conversation.other_username ||
      conversation.recipient_username ||
      conversation.name ||
      "Community member"
    );
  }

  function getInitials(name) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }

  function formatDate(date) {
    if (!date) return "";
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? ""
      : parsed.toLocaleString();
  }

  async function loadConversations() {
    try {
      const data = await apiFetch("/conversations/");
      const list = getList(data);
      setConversations(list);
      setError("");
      return list;
    } catch (err) {
      setError(err.message || "Could not load conversations.");
      return [];
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(conversationId) {
    try {
      const data = await apiFetch(
        `/conversations/${conversationId}/messages/`
      );

      setMessages(getList(data));
      setError("");
    } catch (err) {
      setMessages([]);
      setError(err.message || "Could not load messages.");
    }
  }

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation?.id) {
      setMessages([]);
      loadMessages(selectedConversation.id);
    } else {
      setMessages([]);
    }
  }, [selectedConversation?.id]);

  useEffect(() => {
    async function startConversation() {
      if (!initialContact || !initialContact.owner_id) return;

      const contactKey = `${initialContact.owner_id}-${initialContact.id || "collector"}`;

      if (handledContact.current === contactKey) return;

      handledContact.current = contactKey;
      setError("");

      try {
        const body = {
          recipient_id: initialContact.owner_id,
          content: initialContact.isCollector
            ? "Hello, I would like to ask about your collection services."
            : `Hello, I am interested in your listing: ${initialContact.name || "item"}. Is it still available?`,
        };

        if (initialContact.id && !initialContact.isCollector) {
          body.item_id = initialContact.id;
        }

        const conversation = await apiFetch("/conversations/", {
          method: "POST",
          body,
        });

        await loadConversations();

        if (conversation?.id) {
          setSelectedConversation(conversation);
        } else {
          setError("Conversation created, but its details could not be loaded.");
        }
      } catch (err) {
        handledContact.current = "";
        setError(err.message || "Could not start the conversation.");
      } finally {
        if (onContactHandled) onContactHandled();
      }
    }

    startConversation();
  }, [initialContact]);

  async function handleSendMessage(event) {
    event.preventDefault();

    if (!selectedConversation?.id || !newMessage.trim()) return;

    setSending(true);
    setError("");

    try {
      await apiFetch(
        `/conversations/${selectedConversation.id}/messages/`,
        {
          method: "POST",
          body: { content: newMessage.trim() },
        }
      );

      setNewMessage("");
      await loadMessages(selectedConversation.id);
      await loadConversations();
    } catch (err) {
      setError(err.message || "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  function isMyMessage(message) {
    return (
      message.sender_id === user?.id ||
      message.sender?.id === user?.id
    );
  }

  async function saveEditedMessage(messageId) {
    if (!editText.trim()) return;

    try {
      await apiFetch(`/messages/${messageId}/`, {
        method: "PATCH",
        body: { content: editText.trim() },
      });

      setEditingMessage(null);
      setEditText("");
      await loadMessages(selectedConversation.id);
    } catch (err) {
      setError(err.message || "Could not update the message.");
    }
  }

  async function deleteMessage(messageId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this message?"
    );

    if (!confirmed) return;

    try {
      await apiFetch(`/messages/${messageId}/`, {
        method: "DELETE",
      });

      await loadMessages(selectedConversation.id);
    } catch (err) {
      setError(err.message || "Could not delete the message.");
    }
  }

  return (
    <main className="messages-page">
      <div className="messages-heading">
        <div>
          <span className="messages-eyebrow">STAY CONNECTED</span>
          <h1>Messages</h1>
          <p>Connect with sellers and recycling collectors in your community.</p>
        </div>

        <div className="messages-heading-icon" aria-hidden="true">
          ✉
        </div>
      </div>

      {error && (
        <div className="messages-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}

      <section className="messages-panel">
        <aside className="conversations-sidebar">
          <div className="conversations-heading">
            <div>
              <h2>Conversations</h2>
              <p>Your community chats</p>
            </div>
            <span className="conversation-count">
              {conversations.length}
            </span>
          </div>

          <div className="conversation-list">
            {loading ? (
              <div className="messages-empty">
                <span className="messages-loader" />
                <p>Loading conversations...</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="messages-empty">
                <div className="empty-icon">✉</div>
                <strong>No conversations yet</strong>
                <p>Contact a seller or collector to start chatting.</p>
              </div>
            ) : (
              conversations.map((conversation) => {
                const name = getConversationName(conversation);
                const isActive =
                  selectedConversation?.id === conversation.id;

                return (
                  <button
                    type="button"
                    key={conversation.id}
                    className={`conversation-item ${isActive ? "active" : ""}`}
                    onClick={() => setSelectedConversation(conversation)}
                  >
                    <span className="conversation-avatar">
                      {getInitials(name)}
                    </span>

                    <span className="conversation-details">
                      <strong>{name}</strong>
                      <small>
                        {conversation.item?.name ||
                          conversation.item_name ||
                          "General conversation"}
                      </small>
                    </span>

                    <span className="conversation-arrow">›</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="chat-section">
          {selectedConversation ? (
            <>
              <header className="chat-header">
                <div className="chat-person">
                  <span className="conversation-avatar chat-avatar">
                    {getInitials(getConversationName(selectedConversation))}
                  </span>

                  <div>
                    <h2>{getConversationName(selectedConversation)}</h2>
                    <p>
                      {selectedConversation.item?.name ||
                        selectedConversation.item_name ||
                        "ReUseHub community chat"}
                    </p>
                  </div>
                </div>

                <span className="chat-status">
                  <span className="status-dot" />
                  Community chat
                </span>
              </header>

              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div className="chat-empty">
                    <div className="empty-icon">💬</div>
                    <h3>Start the conversation</h3>
                    <p>Send a message to get things going.</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const mine = isMyMessage(message);

                    return (
                      <div
                        key={message.id}
                        className={`message-row ${mine ? "my-message" : "their-message"}`}
                      >
                        <div className="message-bubble">
                          <span className="message-sender">
                            {mine
                              ? "You"
                              : message.sender_name || "Community member"}
                          </span>

                          {editingMessage === message.id ? (
                            <div className="message-edit-area">
                              <textarea
                                value={editText}
                                onChange={(event) =>
                                  setEditText(event.target.value)
                                }
                                rows={3}
                                aria-label="Edit message"
                              />

                              <div className="message-edit-actions">
                                <button
                                  type="button"
                                  className="message-action-save"
                                  onClick={() => saveEditedMessage(message.id)}
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  className="message-action-cancel"
                                  onClick={() => {
                                    setEditingMessage(null);
                                    setEditText("");
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="message-content">
                              {message.content}
                            </p>
                          )}

                          <div className="message-footer">
                            <small>{formatDate(message.created_at)}</small>

                            {mine && editingMessage !== message.id && (
                              <div className="message-actions">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMessage(message.id);
                                    setEditText(message.content);
                                  }}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() => deleteMessage(message.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form className="message-compose" onSubmit={handleSendMessage}>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(event) => setNewMessage(event.target.value)}
                  placeholder="Write your message here..."
                  aria-label="Write a message"
                />

                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                >
                  {sending ? "Sending..." : "Send"}
                  <span aria-hidden="true">➤</span>
                </button>
              </form>

              <p className="chat-helper-text">
                Keep your conversations friendly and respectful.
              </p>
            </>
          ) : (
            <div className="chat-welcome">
              <div className="welcome-icon">💬</div>
              <span className="messages-eyebrow">YOUR COMMUNITY INBOX</span>
              <h2>Your conversations, all in one place.</h2>
              <p>
                Select a conversation from the left to read messages and
                connect with members of the ReUseHub community.
              </p>
              <span className="welcome-decoration">♻</span>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export default Messages;
