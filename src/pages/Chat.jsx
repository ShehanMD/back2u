
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";

import { onAuthStateChanged } from "firebase/auth";

import {
    collection,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    where,
    writeBatch,
} from "firebase/firestore";

import {
    ArrowLeft,
    MessageCircle,
    Send,
    LoaderCircle,
    AlertCircle,
} from "lucide-react";

import { auth, db } from "../firebase";


// ==========================================
// HELPER FUNCTION
// ==========================================

function formatTime(timestamp) {
    if (!timestamp) return "Sending...";

    const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
    });
}


function Chat() {
    const { conversationId } = useParams();

    // =====================================
    // AUTHENTICATION STATES
    // =====================================

    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    // =====================================
    // CONVERSATION STATES
    // =====================================

    const [conversation, setConversation] = useState(null);
    const [conversationLoading, setConversationLoading] = useState(true);
    const [conversationError, setConversationError] = useState("");
    const [conversationResultId, setConversationResultId] = useState(null);

    // =====================================
    // MESSAGE STATES
    // =====================================

    const [messages, setMessages] = useState([]);
    const [messagesLoading, setMessagesLoading] = useState(true);
    const [messagesError, setMessagesError] = useState("");
    const [messagesConversationId, setMessagesConversationId] = useState(null);

    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [sendError, setSendError] = useState("");

    const messagesEndRef = useRef(null);

    const userId = user?.uid;
    const activeConversationId = conversation?.id;

    // Prevent previous conversation data from appearing
    // while a different conversation is loading.
    const isConversationLoading =
        conversationLoading || conversationResultId !== conversationId;

    const isMessagesLoading =
        messagesLoading || messagesConversationId !== conversationId;


    // =====================================
    // CHECK AUTHENTICATION
    // =====================================

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {
                setUser(currentUser);
                setAuthLoading(false);

                // Reset data when authentication changes.
                setConversation(null);
                setConversationResultId(null);
                setConversationError("");
                setConversationLoading(Boolean(currentUser));

                setMessages([]);
                setMessagesConversationId(null);
                setMessagesError("");
                setMessagesLoading(Boolean(currentUser));
            }
        );

        return () => unsubscribe();
    }, []);


    // =====================================
    // LOAD CONVERSATION
    // =====================================

    useEffect(() => {
        if (!userId || !conversationId) return;

        const conversationRef = doc(
            db,
            "conversations",
            conversationId
        );

        const unsubscribe = onSnapshot(
            conversationRef,
            (snapshot) => {
                if (!snapshot.exists()) {
                    setConversation(null);
                    setConversationError(
                        "This conversation could not be found."
                    );
                    setConversationLoading(false);
                    setConversationResultId(conversationId);
                    return;
                }

                const conversationData = {
                    id: snapshot.id,
                    ...snapshot.data(),
                };

                // Verify that the current user is a participant.
                if (
                    !conversationData.participantIds?.includes(userId)
                ) {
                    setConversation(null);
                    setConversationError(
                        "You do not have access to this conversation."
                    );
                    setConversationLoading(false);
                    setConversationResultId(conversationId);
                    return;
                }

                setConversation(conversationData);
                setConversationError("");
                setConversationLoading(false);
                setConversationResultId(conversationId);
            },
            (error) => {
                console.error("Conversation Loading Error:", error);

                setConversation(null);
                setConversationError(
                    error.code === "permission-denied"
                        ? "You do not have permission to access this conversation."
                        : "Unable to load this conversation. Please try again."
                );

                setConversationLoading(false);
                setConversationResultId(conversationId);
            }
        );

        return () => unsubscribe();
    }, [userId, conversationId]);


    // =====================================
    // LOAD MESSAGES IN REAL TIME
    // =====================================

    useEffect(() => {
        if (
            !userId ||
            !activeConversationId ||
            activeConversationId !== conversationId
        ) {
            return;
        }

        const messagesRef = collection(
            db,
            "conversations",
            conversationId,
            "messages"
        );

        const messagesQuery = query(
            messagesRef,
            orderBy("createdAt", "asc")
        );

        const unsubscribe = onSnapshot(
            messagesQuery,
            (snapshot) => {
                const loadedMessages = snapshot.docs.map(
                    (document) => ({
                        id: document.id,
                        ...document.data(),
                    })
                );

                setMessages(loadedMessages);
                setMessagesLoading(false);
                setMessagesError("");
                setMessagesConversationId(conversationId);
            },
            (error) => {
                console.error("Messages Loading Error:", error);

                setMessagesError(
                    "Unable to load messages. Please check your connection and permissions."
                );

                setMessagesLoading(false);
                setMessagesConversationId(conversationId);
            }
        );

        return () => unsubscribe();
    }, [userId, activeConversationId, conversationId]);


    // =====================================
    // MARK THIS CONVERSATION'S MESSAGES READ
    // =====================================

    useEffect(() => {
        if (
            !userId ||
            !activeConversationId ||
            activeConversationId !== conversationId
        ) {
            return;
        }

        const notificationsQuery = query(
            collection(db, "notifications"),
            where("recipientId", "==", userId)
        );

        const unsubscribe = onSnapshot(
            notificationsQuery,
            async (snapshot) => {
                const unreadNotifications = snapshot.docs.filter(
                    (document) => {
                        const notification = document.data();

                        return (
                            notification.type === "new_message" &&
                            notification.conversationId === activeConversationId &&
                            notification.isRead === false &&
                            notification.senderId !== userId
                        );
                    }
                );

                if (unreadNotifications.length === 0) return;

                try {
                    const batch = writeBatch(db);

                    // Keep the batch below Firestore's write limit.
                    unreadNotifications.slice(0, 450).forEach(
                        (notification) => {
                            batch.update(notification.ref, {
                                isRead: true,
                                readAt: serverTimestamp(),
                            });
                        }
                    );

                    await batch.commit();
                } catch (error) {
                    console.error("Mark Messages as Read Error:", error);
                }
            },
            (error) => {
                console.error("Notification Read Listener Error:", error);
            }
        );

        return () => unsubscribe();
    }, [userId, activeConversationId, conversationId]);


    // =====================================
    // SCROLL TO LATEST MESSAGE
    // =====================================

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages]);


    // =====================================
    // SEND MESSAGE + NOTIFICATION
    // =====================================

    const handleSendMessage = async (event) => {
        event.preventDefault();

        const cleanMessage = message.trim();

        if (!cleanMessage || !user || !conversation) return;

        if (cleanMessage.length > 2000) {
            setSendError("Messages cannot exceed 2000 characters.");
            return;
        }

        if (messagesError) {
            setSendError(
                "Messages are currently unavailable. Please try again."
            );
            return;
        }

        // Identify the other participant.
        const recipientId = conversation.participantIds.find(
            (participantId) => participantId !== user.uid
        );

        if (!recipientId) {
            setSendError("Unable to identify the recipient.");
            return;
        }

        try {
            setIsSending(true);
            setSendError("");

            const batch = writeBatch(db);

            // Messages subcollection.
            const messagesRef = collection(
                db,
                "conversations",
                conversationId,
                "messages"
            );

            const newMessageRef = doc(messagesRef);

            // Notification document reference.
            const notificationRef = doc(
                collection(db, "notifications")
            );

            const senderName =
                user.displayName ||
                user.email?.split("@")[0] ||
                "Back2U User";

            // 1. Save the message.
            batch.set(newMessageRef, {
                senderId: user.uid,
                message: cleanMessage,
                createdAt: serverTimestamp(),
            });

            // 2. Create notification for the recipient.
            batch.set(notificationRef, {
                recipientId,
                senderId: user.uid,
                type: "new_message",
                title: `New message from ${senderName}`,
                message: cleanMessage,
                itemId: conversation.itemId,
                conversationId,
                messageId: newMessageRef.id,
                isRead: false,
                createdAt: serverTimestamp(),
            });

            // 3. Update the conversation's latest message information.
            batch.update(
                doc(db, "conversations", conversationId),
                {
                    lastMessage: cleanMessage,
                    lastMessageId: newMessageRef.id,
                    lastMessageSenderId: user.uid,
                    lastMessageAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                }
            );

            // Save all operations together.
            await batch.commit();

            setMessage("");
        } catch (error) {
            console.error("Send Message Error:", error);

            setSendError(
                error.code === "permission-denied"
                    ? "You do not have permission to send this message. Please check your Firestore rules."
                    : "Unable to send your message. Please try again."
            );
        } finally {
            setIsSending(false);
        }
    };


    // =====================================
    // AUTHENTICATION LOADING
    // =====================================

    if (authLoading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center">
                <LoaderCircle
                    size={34}
                    className="animate-spin text-lime-600"
                />
            </div>
        );
    }


    // =====================================
    // REQUIRE AUTHENTICATION
    // =====================================

    if (!user) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center px-5">
                <div className="text-center">
                    <MessageCircle
                        size={40}
                        className="mx-auto text-lime-600"
                    />

                    <h2 className="mt-4 text-xl font-bold text-slate-900">
                        Sign in required
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Please sign in to access your messages.
                    </p>

                    <Link
                        to="/signin"
                        className="mt-5 inline-flex rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-lime-600"
                    >
                        Sign In
                    </Link>
                </div>
            </div>
        );
    }


    // =====================================
    // CONVERSATION LOADING
    // =====================================

    if (isConversationLoading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center">
                <LoaderCircle
                    size={34}
                    className="animate-spin text-lime-600"
                />
            </div>
        );
    }


    // =====================================
    // CONVERSATION ERROR
    // =====================================

    if (!conversation) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center px-5">
                <div className="max-w-md text-center">
                    <AlertCircle
                        size={40}
                        className="mx-auto text-red-400"
                    />

                    <h2 className="mt-4 text-xl font-bold text-slate-900">
                        Unable to open chat
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        {conversationError ||
                            "This conversation is unavailable."}
                    </p>

                    <Link
                        to="/messages"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-slate-800"
                    >
                        <ArrowLeft size={17} />
                        Back to Messages
                    </Link>
                </div>
            </div>
        );
    }


    // =====================================
    // OTHER PARTICIPANT DETAILS
    // =====================================

    const isStarter = conversation.startedBy === user.uid;

    const otherUserName = isStarter
        ? conversation.itemOwnerName || "Item Owner"
        : conversation.startedByName || "Back2U User";


    // =====================================
    // CHAT UI
    // =====================================

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
            <div className="mx-auto max-w-4xl">

                {/* Back to Messages */}
                <Link
                    to="/messages"
                    className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors duration-200 hover:text-lime-700"
                >
                    <ArrowLeft size={17} />
                    All Messages
                </Link>


                {/* Chat Container */}
                <div className="flex h-[75vh] min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                    {/* Chat Header */}
                    <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime-100 text-lime-700">
                            <MessageCircle size={22} />
                        </div>

                        <div className="min-w-0">
                            <h1 className="truncate font-bold text-slate-900">
                                {otherUserName}
                            </h1>

                            <p className="truncate text-xs text-slate-500">
                                {conversation.itemTitle || "Item Conversation"}
                            </p>
                        </div>
                    </div>


                    {/* Messages Area */}
                    <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 px-4 py-5 sm:px-6">

                        {/* Loading Messages */}
                        {isMessagesLoading && (
                            <div className="flex h-full items-center justify-center">
                                <LoaderCircle
                                    size={28}
                                    className="animate-spin text-lime-600"
                                />
                            </div>
                        )}


                        {/* Message Loading Error */}
                        {!isMessagesLoading && messagesError && (
                            <div className="flex h-full flex-col items-center justify-center text-center">
                                <AlertCircle
                                    size={32}
                                    className="text-red-400"
                                />

                                <p className="mt-3 text-sm font-semibold text-slate-700">
                                    Unable to load messages
                                </p>

                                <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                                    {messagesError}
                                </p>
                            </div>
                        )}


                        {/* Empty Conversation */}
                        {!isMessagesLoading &&
                            !messagesError &&
                            messages.length === 0 && (
                                <div className="flex h-full flex-col items-center justify-center text-center">
                                    <MessageCircle
                                        size={38}
                                        className="text-slate-300"
                                    />

                                    <p className="mt-3 font-semibold text-slate-700">
                                        Start the conversation
                                    </p>

                                    <p className="mt-1 text-sm text-slate-400">
                                        Send a message about this item.
                                    </p>
                                </div>
                            )}


                        {/* Display Messages */}
                        {!isMessagesLoading &&
                            !messagesError &&
                            messages.map((chatMessage) => {
                                const isOwnMessage =
                                    chatMessage.senderId === user.uid;

                                return (
                                    <div
                                        key={chatMessage.id}
                                        className={`flex ${
                                            isOwnMessage
                                                ? "justify-end"
                                                : "justify-start"
                                        }`}
                                    >
                                        <div
                                            className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                                                isOwnMessage
                                                    ? "rounded-br-sm bg-lime-500 text-slate-950"
                                                    : "rounded-bl-sm bg-white text-slate-800 shadow-sm"
                                            }`}
                                        >
                                            <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                                {chatMessage.message}
                                            </p>

                                            <p
                                                className={`mt-1 text-right text-[10px] ${
                                                    isOwnMessage
                                                        ? "text-slate-700/70"
                                                        : "text-slate-400"
                                                }`}
                                            >
                                                {formatTime(chatMessage.createdAt)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}

                        <div ref={messagesEndRef} />
                    </div>


                    {/* Send Error */}
                    {sendError && (
                        <div className="border-t border-red-100 bg-red-50 px-4 py-2">
                            <p className="text-xs text-red-600">
                                {sendError}
                            </p>
                        </div>
                    )}


                    {/* Message Input */}
                    <form
                        onSubmit={handleSendMessage}
                        className="flex items-end gap-3 border-t border-slate-200 bg-white p-3 sm:p-4"
                    >
                        <textarea
                            value={message}
                            onChange={(event) => {
                                setMessage(event.target.value);
                                setSendError("");
                            }}
                            onKeyDown={(event) => {
                                // Enter sends the message.
                                // Shift + Enter adds a new line.
                                if (
                                    event.key === "Enter" &&
                                    !event.shiftKey
                                ) {
                                    event.preventDefault();

                                    if (
                                        !isSending &&
                                        message.trim()
                                    ) {
                                        event.currentTarget.form?.requestSubmit();
                                    }
                                }
                            }}
                            placeholder="Type a message..."
                            rows={1}
                            maxLength={2000}
                            disabled={Boolean(messagesError)}
                            className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-colors duration-200 focus:border-lime-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <button
                            type="submit"
                            disabled={
                                isSending ||
                                !message.trim() ||
                                Boolean(messagesError)
                            }
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime-500 text-slate-950 transition-colors duration-200 hover:bg-lime-600 disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Send message"
                        >
                            {isSending ? (
                                <LoaderCircle
                                    size={19}
                                    className="animate-spin"
                                />
                            ) : (
                                <Send size={19} />
                            )}
                        </button>
                    </form>
                </div>


                {/* Character Count */}
                <p className="mt-2 text-right text-xs text-slate-400">
                    {message.length}/2000 characters
                </p>
            </div>
        </main>
    );
}

export default Chat;
