
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { onAuthStateChanged } from "firebase/auth";

import {
    collection,
    onSnapshot,
    query,
    where,
} from "firebase/firestore";

import {
    ArrowLeft,
    MessageCircle,
    LoaderCircle,
    Package,
    UserRound,
} from "lucide-react";

import { auth, db } from "../firebase";


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getTime(timestamp) {

    if (!timestamp) return 0;

    if (typeof timestamp.toMillis === "function") {
        return timestamp.toMillis();
    }

    const date = new Date(timestamp);

    return Number.isNaN(date.getTime())
        ? 0
        : date.getTime();
}


function formatDate(timestamp) {

    if (!timestamp) return "";

    const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
}


function Messages() {

    // =====================================
    // AUTHENTICATION
    // =====================================

    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);


    // =====================================
    // CONVERSATION STATES
    // =====================================

    const [conversations, setConversations] = useState([]);

    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");


    // =====================================
    // NOTIFICATION STATES
    // =====================================

    const [notifications, setNotifications] = useState([]);


    // =====================================
    // CHECK AUTHENTICATION
    // =====================================

    useEffect(() => {

        const unsubscribe = onAuthStateChanged(
            auth,

            (currentUser) => {

                setUser(currentUser);
                setAuthLoading(false);

            }
        );

        return () => unsubscribe();

    }, []);


    // =====================================
    // LOAD USER CONVERSATIONS
    // =====================================

    useEffect(() => {

        if (!user) {

            setConversations([]);
            setIsLoading(false);

            return;
        }

        setIsLoading(true);
        setErrorMessage("");


        // Only load conversations where current user is a participant
        const conversationsQuery = query(
            collection(db, "conversations"),
            where("participantIds", "array-contains", user.uid)
        );


        const unsubscribe = onSnapshot(
            conversationsQuery,

            (snapshot) => {

                const conversationList = snapshot.docs.map(
                    (document) => ({
                        id: document.id,
                        ...document.data(),
                    })
                );


                // Newest conversations first
                conversationList.sort(
                    (a, b) => {

                        const dateA = getTime(
                            a.updatedAt || a.createdAt
                        );

                        const dateB = getTime(
                            b.updatedAt || b.createdAt
                        );

                        return dateB - dateA;

                    }
                );


                setConversations(conversationList);
                setIsLoading(false);
                setErrorMessage("");

            },

            (error) => {

                console.error("Conversations Error:", error);

                setErrorMessage(
                    "Unable to load your conversations. Please try again."
                );

                setIsLoading(false);

            }
        );


        return () => unsubscribe();

    }, [user?.uid]);


    // =====================================
    // LOAD USER NOTIFICATIONS
    // =====================================

    useEffect(() => {

        if (!user) {

            setNotifications([]);
            return;
        }


        const notificationsQuery = query(
            collection(db, "notifications"),
            where("recipientId", "==", user.uid)
        );


        const unsubscribe = onSnapshot(
            notificationsQuery,

            (snapshot) => {

                const notificationList = snapshot.docs.map(
                    (document) => ({
                        id: document.id,
                        ...document.data(),
                    })
                );

                setNotifications(notificationList);

            },

            (error) => {

                console.error(
                    "Messages Notification Error:",
                    error
                );

            }
        );


        return () => unsubscribe();

    }, [user?.uid]);


    // =====================================
    // AUTHENTICATION LOADING
    // =====================================

    if (authLoading) {

        return (

            <div className="flex min-h-[60vh] items-center justify-center">

                <LoaderCircle
                    size={32}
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

            <main className="flex min-h-[70vh] items-center justify-center px-5">

                <div className="max-w-md text-center">

                    <MessageCircle
                        size={42}
                        className="mx-auto text-lime-600"
                    />

                    <h1 className="mt-4 text-2xl font-bold text-slate-900">
                        Sign in to view messages
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Please sign in to access your conversations.
                    </p>

                    <Link
                        to="/signin"
                        className="mt-6 inline-flex rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-lime-600"
                    >
                        Sign In
                    </Link>

                </div>

            </main>

        );

    }


    // =====================================
    // UNREAD MESSAGE COUNT
    // =====================================

    const getUnreadCount = (conversationId) => {

        return notifications.filter(
            (notification) => (

                notification.type === "new_message" &&

                notification.conversationId === conversationId &&

                notification.isRead === false &&

                notification.senderId !== user.uid

            )
        ).length;

    };


    // =====================================
    // MESSAGES PAGE UI
    // =====================================

    return (

        <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">

            <div className="mx-auto max-w-4xl">

                {/* Back Button */}
                <Link
                    to="/items"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors duration-200 hover:text-lime-700"
                >
                    <ArrowLeft size={17} />
                    Back to Items
                </Link>


                {/* Page Heading */}
                <div className="mb-8">

                    <div className="flex items-center gap-3">

                        <MessageCircle
                            size={27}
                            className="text-lime-600"
                        />

                        <h1 className="text-3xl font-black tracking-tight text-slate-950">
                            Messages
                        </h1>

                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                        Your conversations with the Back2U community.
                    </p>

                </div>


                {/* ================================= */}
                {/* LOADING */}
                {/* ================================= */}

                {isLoading && (

                    <div className="flex min-h-48 items-center justify-center">

                        <LoaderCircle
                            size={32}
                            className="animate-spin text-lime-600"
                        />

                    </div>

                )}


                {/* ================================= */}
                {/* ERROR */}
                {/* ================================= */}

                {!isLoading && errorMessage && (

                    <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
                        {errorMessage}
                    </div>

                )}


                {/* ================================= */}
                {/* EMPTY STATE */}
                {/* ================================= */}

                {!isLoading &&
                    !errorMessage &&
                    conversations.length === 0 && (

                        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">

                            <MessageCircle
                                size={42}
                                className="mx-auto text-slate-300"
                            />

                            <h2 className="mt-4 text-lg font-bold text-slate-900">
                                No conversations yet
                            </h2>

                            <p className="mt-2 text-sm text-slate-500">
                                Open an item listing and contact its owner or finder to start a conversation.
                            </p>

                            <Link
                                to="/items"
                                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-lime-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors duration-200 hover:bg-lime-600"
                            >
                                <Package size={17} />
                                Explore Items
                            </Link>

                        </div>

                    )}


                {/* ================================= */}
                {/* CONVERSATION LIST */}
                {/* ================================= */}

                {!isLoading &&
                    !errorMessage &&
                    conversations.length > 0 && (

                        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">

                            {conversations.map((conversation) => {

                                // Identify the other participant
                                const isStarter =
                                    conversation.startedBy === user.uid;

                                const otherName = isStarter
                                    ? conversation.itemOwnerName || "Item Owner"
                                    : conversation.startedByName || "Back2U User";


                                // Unread message count
                                const unreadCount = getUnreadCount(
                                    conversation.id
                                );


                                // Last message information
                                const lastMessage =
                                    conversation.lastMessage || "";

                                const isOwnLastMessage =
                                    conversation.lastMessageSenderId === user.uid;


                                return (

                                    <Link
                                        key={conversation.id}
                                        to={`/messages/${conversation.id}`}
                                        className={`flex items-center gap-4 p-4 transition-colors duration-200 hover:bg-slate-50 sm:p-5 ${
                                            unreadCount > 0
                                                ? "bg-lime-50/40"
                                                : ""
                                        }`}
                                    >

                                        {/* User Icon */}
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lime-50 text-lime-700">
                                            <UserRound size={23} />
                                        </div>


                                        {/* Conversation Details */}
                                        <div className="min-w-0 flex-1">

                                            <div className="flex flex-wrap items-center justify-between gap-2">

                                                <div className="flex min-w-0 items-center gap-2">

                                                    <h3 className="truncate font-bold text-slate-900">
                                                        {otherName}
                                                    </h3>

                                                    {unreadCount > 0 && (

                                                        <span className="shrink-0 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                                            {unreadCount} new
                                                        </span>

                                                    )}

                                                </div>


                                                <span className="shrink-0 text-xs text-slate-400">
                                                    {formatDate(
                                                        conversation.lastMessageAt ||
                                                        conversation.updatedAt ||
                                                        conversation.createdAt
                                                    )}
                                                </span>

                                            </div>


                                            {/* Item Title */}
                                            <p className="mt-1 truncate text-sm font-semibold text-slate-700">
                                                {conversation.itemTitle || "Item Conversation"}
                                            </p>


                                            {/* Last Message */}
                                            <p
                                                className={`mt-1 truncate text-xs ${
                                                    unreadCount > 0
                                                        ? "font-semibold text-slate-700"
                                                        : "text-slate-400"
                                                }`}
                                            >

                                                {lastMessage ? (
                                                    <>
                                                        {isOwnLastMessage ? "You: " : ""}
                                                        {lastMessage}
                                                    </>
                                                ) : (
                                                    "Start a conversation"
                                                )}

                                            </p>

                                        </div>


                                        {/* Message Icon */}
                                        <MessageCircle
                                            size={19}
                                            className={`shrink-0 ${
                                                unreadCount > 0
                                                    ? "text-lime-600"
                                                    : "text-slate-300"
                                            }`}
                                        />

                                    </Link>

                                );

                            })}

                        </div>

                    )}

            </div>

        </main>

    );

}

export default Messages;
