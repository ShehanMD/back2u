
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { onAuthStateChanged } from "firebase/auth";

import {
    addDoc,
    collection,
    doc,
    getDocs,
    onSnapshot,
    query,
    serverTimestamp,
    updateDoc,
    where,
    writeBatch,
} from "firebase/firestore";

import { motion } from "motion/react";

import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Inbox,
    MapPin,
    MessageCircle,
    MessageSquare,
    PackageCheck,
    Pencil,
    Send,
    UserRound,
    XCircle,
} from "lucide-react";

import { auth, db } from "../firebase";


// ==========================================
// HELPER FUNCTIONS
// ==========================================

const formatDate = (value) => {
    if (!value) return "Not available";

    const date =
        typeof value.toDate === "function"
            ? value.toDate()
            : new Date(value);

    if (Number.isNaN(date.getTime())) return "Not available";

    return new Intl.DateTimeFormat("en-LK", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(date);
};


const getTimestamp = (value) => {
    if (!value) return 0;

    if (typeof value.toMillis === "function") {
        return value.toMillis();
    }

    if (typeof value.toDate === "function") {
        return value.toDate().getTime();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};


const getStatusStyle = (status) => {
    switch (status) {
        case "accepted":
            return "bg-green-100 text-green-700";

        case "rejected":
            return "bg-red-100 text-red-700";

        default:
            return "bg-amber-100 text-amber-700";
    }
};


const getRequestStatusMessage = (status) => {
    switch (status) {
        case "accepted":
            return "The post owner has accepted your request.";

        case "rejected":
            return "The post owner has rejected your request.";

        default:
            return "Your request has been submitted and is waiting for the post owner's response.";
    }
};


const getItemStatusStyle = (status) => {
    switch (status) {
        case "found":
            return "bg-green-100 text-green-700";

        case "returned":
            return "bg-blue-100 text-blue-700";

        default:
            return "bg-amber-100 text-amber-700";
    }
};


// Compare Firebase Auth UIDs.
const normalizeUid = (value) =>
    typeof value === "string" ? value.trim() : "";


const isItemOwner = (post, currentUser) => {
    const ownerUid = normalizeUid(post?.userId);
    const currentUid = normalizeUid(currentUser?.uid);

    return Boolean(
        ownerUid &&
        currentUid &&
        ownerUid === currentUid
    );
};


function ItemDetails() {
    const { itemId } = useParams();
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const [item, setItem] = useState(null);
    const [itemLoading, setItemLoading] = useState(true);
    const [loadedItemId, setLoadedItemId] = useState(null);
    const [itemNotFound, setItemNotFound] = useState(false);

    const [incomingRequests, setIncomingRequests] = useState([]);
    const [myRequests, setMyRequests] = useState([]);

    const [conversations, setConversations] = useState([]);
    const [notifications, setNotifications] = useState([]);

    const [dataError, setDataError] = useState("");
    const [feedback, setFeedback] = useState("");
    const [actionLoading, setActionLoading] = useState("");

    const userId = user?.uid;

    const isItemLoading =
        itemLoading || loadedItemId !== itemId;


    // =====================================
    // 1. LISTEN TO FIREBASE AUTHENTICATION
    // =====================================

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {
                setUser(currentUser);
                setAuthLoading(false);

                // Clear data belonging to the previous user.
                setIncomingRequests([]);
                setMyRequests([]);
                setConversations([]);
                setNotifications([]);
                setDataError("");
            },
            (error) => {
                console.error("Authentication error:", error);
                setAuthLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);


    // =====================================
    // 2. LISTEN TO THE SELECTED ITEM
    // =====================================

    useEffect(() => {
        if (!itemId) return;

        const itemRef = doc(db, "items", itemId);

        const unsubscribe = onSnapshot(
            itemRef,
            (snapshot) => {
                if (snapshot.exists()) {
                    setItem({
                        id: snapshot.id,
                        ...snapshot.data(),
                    });

                    setItemNotFound(false);
                } else {
                    setItem(null);
                    setItemNotFound(true);
                }

                setLoadedItemId(itemId);
                setItemLoading(false);
            },
            (error) => {
                console.error("Item loading error:", error);

                setItem(null);
                setItemNotFound(true);
                setDataError("Unable to load this item.");

                setLoadedItemId(itemId);
                setItemLoading(false);
            }
        );

        return () => unsubscribe();
    }, [itemId]);


    // =====================================
    // 3. LISTEN TO REQUESTS, CONVERSATIONS
    //    AND NOTIFICATIONS
    // =====================================

    useEffect(() => {
        if (authLoading || !userId) return;


        // Incoming requests for items owned by this user.
        const incomingQuery = query(
            collection(db, "itemRequests"),
            where("itemOwnerId", "==", userId)
        );

        const unsubscribeIncoming = onSnapshot(
            incomingQuery,
            (snapshot) => {
                const requests = snapshot.docs
                    .map((requestDoc) => ({
                        id: requestDoc.id,
                        ...requestDoc.data(),
                    }))
                    .filter((request) => request.itemId === itemId)
                    .sort(
                        (a, b) =>
                            getTimestamp(b.createdAt) -
                            getTimestamp(a.createdAt)
                    );

                setIncomingRequests(requests);
            },
            (error) => {
                console.error("Incoming requests error:", error);
                setDataError("Unable to load incoming requests.");
            }
        );


        // Requests submitted by the current user.
        const myRequestsQuery = query(
            collection(db, "itemRequests"),
            where("requesterId", "==", userId)
        );

        const unsubscribeMyRequests = onSnapshot(
            myRequestsQuery,
            (snapshot) => {
                const requests = snapshot.docs
                    .map((requestDoc) => ({
                        id: requestDoc.id,
                        ...requestDoc.data(),
                    }))
                    .filter((request) => request.itemId === itemId)
                    .sort(
                        (a, b) =>
                            getTimestamp(b.createdAt) -
                            getTimestamp(a.createdAt)
                    );

                setMyRequests(requests);
            },
            (error) => {
                console.error("My requests error:", error);
                setDataError(
                    "Unable to load your request information."
                );
            }
        );


        // Conversations in which the current user participates.
        const conversationsQuery = query(
            collection(db, "conversations"),
            where("participantIds", "array-contains", userId)
        );

        const unsubscribeConversations = onSnapshot(
            conversationsQuery,
            (snapshot) => {
                const currentItemConversations = snapshot.docs
                    .map((conversationDoc) => ({
                        id: conversationDoc.id,
                        ...conversationDoc.data(),
                    }))
                    .filter(
                        (conversation) =>
                            conversation.itemId === itemId
                    )
                    .sort(
                        (a, b) =>
                            getTimestamp(b.updatedAt) -
                            getTimestamp(a.updatedAt)
                    );

                setConversations(currentItemConversations);
            },
            (error) => {
                console.error("Conversations error:", error);
                setDataError("Unable to load conversations.");
            }
        );


        // Notifications received by the current user.
        const notificationsQuery = query(
            collection(db, "notifications"),
            where("recipientId", "==", userId)
        );

        const unsubscribeNotifications = onSnapshot(
            notificationsQuery,
            (snapshot) => {
                const userNotifications = snapshot.docs.map(
                    (notificationDoc) => ({
                        id: notificationDoc.id,
                        ...notificationDoc.data(),
                    })
                );

                setNotifications(userNotifications);
            },
            (error) => {
                console.error("Notifications error:", error);
                setDataError("Unable to load notifications.");
            }
        );


        return () => {
            unsubscribeIncoming();
            unsubscribeMyRequests();
            unsubscribeConversations();
            unsubscribeNotifications();
        };
    }, [userId, authLoading, itemId]);


    // =====================================
    // 4. DETERMINE CURRENT USER'S ROLE
    // =====================================

    const isOwner = isItemOwner(item, user);

    const myRequestId = user
        ? `${itemId}_${user.uid}`
        : null;

    const myRequest =
        myRequests.find(
            (request) => request.id === myRequestId
        ) ||
        myRequests.find(
            (request) => request.itemId === itemId
        );


    // =====================================
    // 5. SEND A CLAIM / FOUND REPORT REQUEST
    // =====================================

    const handleSendRequest = async () => {
        if (!user) {
            navigate("/signin");
            return;
        }

        if (!item || item.status !== "active") {
            setFeedback(
                "This item is no longer available for requests."
            );
            return;
        }

        if (isItemOwner(item, user)) {
            setFeedback(
                "You cannot send a request for your own post."
            );
            return;
        }

        if (myRequest) {
            setFeedback(
                "You have already submitted a request for this item."
            );
            return;
        }

        try {
            setActionLoading("request");
            setFeedback("");

            const existingRequestsQuery = query(
                collection(db, "itemRequests"),
                where("requesterId", "==", user.uid)
            );

            const existingRequestsSnapshot = await getDocs(
                existingRequestsQuery
            );

            const existingRequest =
                existingRequestsSnapshot.docs.find(
                    (requestDoc) =>
                        requestDoc.data().itemId === itemId
                );

            if (existingRequest) {
                setFeedback(
                    "You have already submitted a request for this item."
                );

                return;
            }

            const requestType =
                item.type === "found"
                    ? "claim"
                    : "found_report";

            const requestId = `${itemId}_${user.uid}`;

            const requestRef = doc(
                db,
                "itemRequests",
                requestId
            );

            const notificationRef = doc(
                collection(db, "notifications")
            );

            const requestData = {
                itemId: item.id,
                itemTitle: item.title,
                itemType: item.type,
                itemOwnerId: item.userId,
                requesterId: user.uid,
                requesterName:
                    user.displayName ||
                    user.email ||
                    "Anonymous User",
                requestType,
                status: "pending",
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };

            const notificationData = {
                recipientId: item.userId,
                senderId: user.uid,
                type:
                    requestType === "claim"
                        ? "claim_request"
                        : "found_report",
                title:
                    requestType === "claim"
                        ? "New Claim Request"
                        : "Someone Found Your Item",
                message:
                    requestType === "claim"
                        ? `${user.displayName || "Someone"} claims this item belongs to them.`
                        : `${user.displayName || "Someone"} reported finding your lost item.`,
                itemId: item.id,
                requestId,
                isRead: false,
                createdAt: serverTimestamp(),
            };

            const batch = writeBatch(db);

            batch.set(requestRef, requestData);
            batch.set(notificationRef, notificationData);

            await batch.commit();

            setFeedback(
                "Your request has been submitted successfully."
            );
        } catch (error) {
            console.error("Request submission error:", error);

            setFeedback(
                "Something went wrong while submitting your request. Please try again."
            );
        } finally {
            setActionLoading("");
        }
    };


    // =====================================
    // 6. ACCEPT OR REJECT AN INCOMING REQUEST
    // =====================================

    const handleRequestDecision = async (requestId, status) => {
        if (!user || !isOwner) return;

        try {
            setActionLoading(requestId);
            setFeedback("");

            const requestRef = doc(
                db,
                "itemRequests",
                requestId
            );

            await updateDoc(requestRef, {
                status,
                updatedAt: serverTimestamp(),
            });

            setFeedback(
                status === "accepted"
                    ? "Request accepted successfully."
                    : "Request rejected."
            );
        } catch (error) {
            console.error("Request update error:", error);

            setFeedback(
                "Unable to update this request. Please check your permissions."
            );
        } finally {
            setActionLoading("");
        }
    };


    // =====================================
    // 7. UPDATE ITEM STATUS
    // =====================================

    const handleUpdateItemStatus = async () => {
        if (!user || !item || !isOwner) return;

        let newStatus;

        if (item.type === "lost" && item.status === "active") {
            newStatus = "found";
        } else if (
            item.type === "found" &&
            item.status === "active"
        ) {
            newStatus = "returned";
        } else {
            return;
        }

        try {
            setActionLoading("item-status");
            setFeedback("");

            const itemRef = doc(db, "items", item.id);

            await updateDoc(itemRef, {
                status: newStatus,
                updatedAt: serverTimestamp(),
            });

            setFeedback(
                newStatus === "found"
                    ? "Item status updated to Found."
                    : "Item status updated to Returned."
            );
        } catch (error) {
            console.error("Item status update error:", error);

            setFeedback(
                "Unable to update the item status. Please try again."
            );
        } finally {
            setActionLoading("");
        }
    };


    // =====================================
    // 8. START A CONVERSATION WITH THE OWNER
    // =====================================

    const handleContactOwner = async () => {
        if (!user) {
            navigate("/signin");
            return;
        }

        if (!item) return;

        if (isItemOwner(item, user)) {
            setFeedback(
                "This is your post. Use Edit Post or manage its status instead."
            );
            return;
        }

        if (item.status !== "active") {
            setFeedback(
                "This item is no longer available for conversations."
            );
            return;
        }

        const ownerId = normalizeUid(item.userId);
        const currentUid = normalizeUid(user.uid);

        if (
            !ownerId ||
            !currentUid ||
            ownerId === currentUid
        ) {
            setFeedback(
                "Unable to identify the item owner. Please try again."
            );
            return;
        }

        try {
            setActionLoading("conversation");
            setFeedback("");

            const userConversationsQuery = query(
                collection(db, "conversations"),
                where(
                    "participantIds",
                    "array-contains",
                    currentUid
                )
            );

            const userConversationsSnapshot = await getDocs(
                userConversationsQuery
            );

            const existingConversation =
                userConversationsSnapshot.docs.find(
                    (conversationDoc) => {
                        const conversation = conversationDoc.data();

                        const participants = Array.isArray(
                            conversation.participantIds
                        )
                            ? conversation.participantIds
                            : [];

                        return (
                            conversation.itemId === item.id &&
                            participants.includes(currentUid) &&
                            participants.includes(ownerId)
                        );
                    }
                );

            if (existingConversation) {
                navigate(
                    `/messages/${existingConversation.id}`
                );
                return;
            }

            const newConversation = await addDoc(
                collection(db, "conversations"),
                {
                    itemId: item.id,
                    itemTitle: item.title,
                    itemOwnerId: ownerId,
                    itemOwnerName: item.userName || "",
                    participantIds: [currentUid, ownerId],
                    startedBy: currentUid,
                    startedByName:
                        user.displayName ||
                        user.email ||
                        "Back2U User",
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                }
            );

            navigate(`/messages/${newConversation.id}`);
        } catch (error) {
            console.error("Conversation error:", error);

            setFeedback(
                error.code === "permission-denied"
                    ? "Unable to start this conversation. Please check that your account and the item owner's account have active Back2U profiles, and that the latest Firestore rules are published."
                    : "Unable to open the conversation. Please try again."
            );
        } finally {
            setActionLoading("");
        }
    };


    // =====================================
    // 9. CALCULATE UNREAD MESSAGE COUNT
    // =====================================

    const getUnreadCount = (conversationId) => {
        return notifications.filter(
            (notification) =>
                notification.type === "new_message" &&
                notification.conversationId === conversationId &&
                notification.isRead === false
        ).length;
    };


    // =====================================
    // 10. LOADING AND ERROR SCREENS
    // =====================================

    if (authLoading || isItemLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />

                    <p className="text-sm text-slate-500">
                        Loading item details...
                    </p>
                </div>
            </div>
        );
    }


    if (itemNotFound || !item) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
                <div className="max-w-md text-center">
                    <AlertCircle
                        size={48}
                        className="mx-auto mb-4 text-slate-400"
                    />

                    <h2 className="text-2xl font-bold text-slate-800">
                        Item Not Found
                    </h2>

                    <p className="mt-2 text-slate-500">
                        This item may have been deleted or the link may be incorrect.
                    </p>

                    <Link
                        to="/items"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700"
                    >
                        <ArrowLeft size={18} />
                        Back to Items
                    </Link>
                </div>
            </div>
        );
    }


    // =====================================
    // 11. MAIN UI
    // =====================================

    const requestButtonText =
        item.type === "found"
            ? "This is My Item"
            : "I Found This Item";


    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">

                {/* Back button */}
                <Link
                    to="/items"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-green-600"
                >
                    <ArrowLeft size={18} />
                    Back to Lost & Found
                </Link>


                {/* Error / feedback messages */}
                {dataError && (
                    <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle size={18} />
                        {dataError}
                    </div>
                )}

                {feedback && (
                    <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                        {feedback}
                    </div>
                )}


                {/* Item details */}
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                    <div className="grid grid-cols-1 lg:grid-cols-2">

                        {/* Item image */}
                        <div className="flex min-h-[280px] items-center justify-center bg-slate-100 lg:min-h-[450px]">
                            {item.imageUrl ? (
                                <img
                                    src={item.imageUrl}
                                    alt={item.title}
                                    className="h-full max-h-[550px] w-full object-contain"
                                />
                            ) : (
                                <div className="flex flex-col items-center gap-3 text-slate-400">
                                    <PackageCheck size={55} />
                                    <p className="text-sm">
                                        No image available
                                    </p>
                                </div>
                            )}
                        </div>


                        {/* Item information */}
                        <div className="flex flex-col p-6 sm:p-8">
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                                        item.type === "lost"
                                            ? "bg-green-100 text-green-700"
                                            : "bg-red-100 text-red-700"
                                    }`}
                                >
                                    {item.type}
                                </span>

                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${getItemStatusStyle(
                                        item.status
                                    )}`}
                                >
                                    {item.status || "active"}
                                </span>
                            </div>


                            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                                {item.title}
                            </h1>

                            <p className="mt-4 whitespace-pre-wrap leading-7 text-slate-600">
                                {item.description || "No description provided."}
                            </p>


                            <div className="mt-7 space-y-4 border-t border-slate-100 pt-6">
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <PackageCheck
                                        size={19}
                                        className="shrink-0 text-green-600"
                                    />

                                    <span>
                                        <strong className="text-slate-800">
                                            Category:
                                        </strong>{" "}
                                        {item.category || "Not specified"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <MapPin
                                        size={19}
                                        className="shrink-0 text-green-600"
                                    />

                                    <span>
                                        <strong className="text-slate-800">
                                            Location:
                                        </strong>{" "}
                                        {item.location || "Not specified"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <CalendarDays
                                        size={19}
                                        className="shrink-0 text-green-600"
                                    />

                                    <span>
                                        <strong className="text-slate-800">
                                            Date:
                                        </strong>{" "}
                                        {formatDate(item.itemDate)}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <UserRound
                                        size={19}
                                        className="shrink-0 text-green-600"
                                    />

                                    <span>
                                        <strong className="text-slate-800">
                                            Posted by:
                                        </strong>{" "}
                                        {item.userName || "Unknown user"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Clock3
                                        size={19}
                                        className="shrink-0 text-green-600"
                                    />

                                    <span>
                                        <strong className="text-slate-800">
                                            Posted on:
                                        </strong>{" "}
                                        {formatDate(item.createdAt)}
                                    </span>
                                </div>
                            </div>


                            {/* Actions for item owner */}
                            {isOwner && (
                                <div className="mt-8 border-t border-slate-100 pt-6">
                                    <p className="mb-3 text-sm font-medium text-slate-600">
                                        Manage your post
                                    </p>

                                    <Link
                                        to={`/edit-post/${item.id}`}
                                        className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-green-600 px-5 py-3 font-semibold text-green-700 transition hover:bg-green-50"
                                    >
                                        <Pencil size={18} />
                                        Edit Post
                                    </Link>

                                    {item.status === "active" && (
                                        <button
                                            onClick={handleUpdateItemStatus}
                                            disabled={Boolean(actionLoading)}
                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {actionLoading === "item-status" ? (
                                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                            ) : (
                                                <CheckCircle2 size={19} />
                                            )}

                                            {item.type === "lost"
                                                ? "Mark as Found"
                                                : "Mark as Returned"}
                                        </button>
                                    )}
                                </div>
                            )}


                            {/* Actions for other users */}
                            {!isOwner && (
                                <div className="mt-8 border-t border-slate-100 pt-6">
                                    {item.status === "active" && (
                                        <button
                                            onClick={handleSendRequest}
                                            disabled={
                                                Boolean(actionLoading) ||
                                                Boolean(myRequest)
                                            }
                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {actionLoading === "request" ? (
                                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                            ) : (
                                                <Send size={18} />
                                            )}

                                            {myRequest
                                                ? "Request Already Submitted"
                                                : requestButtonText}
                                        </button>
                                    )}


                                    {myRequest && (
                                        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <p className="text-sm font-semibold text-slate-800">
                                                    Your Request Status
                                                </p>

                                                <span
                                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${getStatusStyle(
                                                        myRequest.status
                                                    )}`}
                                                >
                                                    {myRequest.status || "pending"}
                                                </span>
                                            </div>

                                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                                {getRequestStatusMessage(
                                                    myRequest.status
                                                )}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-400">
                                                {myRequest.requestType === "claim"
                                                    ? "Request type: This is my item"
                                                    : "Request type: I found this item"}
                                            </p>
                                        </div>
                                    )}


                                    {item.status !== "active" && (
                                        <p className="rounded-xl bg-slate-100 p-4 text-center text-sm text-slate-600">
                                            This item is no longer accepting new requests.
                                        </p>
                                    )}


                                    <button
                                        onClick={handleContactOwner}
                                        disabled={
                                            Boolean(actionLoading) ||
                                            item.status !== "active"
                                        }
                                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-green-600 px-5 py-3 font-semibold text-green-700 transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {actionLoading === "conversation" ? (
                                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-green-600 border-t-transparent" />
                                        ) : (
                                            <MessageCircle size={19} />
                                        )}

                                        Contact Owner
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>


                {/* Incoming requests - visible only to the owner */}
                {isOwner && (
                    <motion.section
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.1 }}
                        className="mt-6 overflow-hidden rounded-3xl border-5 border-slate-500 bg-white p-4 shadow-sm sm:mt-8 sm:p-6"
                    >
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700">
                                <Inbox size={21} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                                    Responses to your post
                                </h2>

                                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                                    People who have responded to this listing.
                                </p>
                            </div>

                            <span className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-lime-100 px-2 text-sm font-black text-lime-800">
                                {incomingRequests.length}
                            </span>
                        </div>


                        {incomingRequests.length === 0 ? (
                            <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-7 text-center">
                                <Inbox
                                    size={30}
                                    className="mx-auto mb-2 text-slate-300"
                                />

                                <p className="text-sm font-semibold text-slate-600">
                                    No requests yet
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                    Responses to your post will appear here.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {incomingRequests.map((request) => {
                                    const requestStatus =
                                        request.status || "pending";

                                    return (
                                        <div
                                            key={request.id}
                                            className="flex gap-3 py-3 first:pt-1 last:pb-1 sm:gap-4 sm:py-4"
                                        >
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                                                {(
                                                    (request.requesterName || "U").trim()[0] ||
                                                    "U"
                                                ).toUpperCase()}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                                    <h3 className="min-w-0 truncate text-sm font-bold text-slate-900">
                                                        {request.requesterName ||
                                                            "Unknown user"}
                                                    </h3>

                                                    <span
                                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(
                                                            requestStatus
                                                        )}`}
                                                    >
                                                        {requestStatus}
                                                    </span>
                                                </div>

                                                <p className="mt-1 text-xs leading-5 text-slate-600">
                                                    {request.requestType === "claim"
                                                        ? "This person thinks the item belongs to them."
                                                        : "This person reports finding your item."}
                                                </p>

                                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-[10px] text-slate-400 sm:text-xs">
                                                        {request.requestType === "claim"
                                                            ? "Claim request"
                                                            : "Found report"}{" "}
                                                        · {formatDate(request.createdAt)}
                                                    </span>

                                                    {requestStatus === "pending" && (
                                                        <div className="flex shrink-0 items-center gap-2">
                                                            <button
                                                                onClick={() =>
                                                                    handleRequestDecision(
                                                                        request.id,
                                                                        "accepted"
                                                                    )
                                                                }
                                                                disabled={Boolean(actionLoading)}
                                                                className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition duration-200 hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                                                            >
                                                                <CheckCircle2 size={13} />
                                                                {actionLoading === request.id
                                                                    ? "Updating"
                                                                    : "Accept"}
                                                            </button>

                                                            <button
                                                                onClick={() =>
                                                                    handleRequestDecision(
                                                                        request.id,
                                                                        "rejected"
                                                                    )
                                                                }
                                                                disabled={Boolean(actionLoading)}
                                                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 transition duration-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                                                            >
                                                                <XCircle size={13} />
                                                                Reject
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </motion.section>
                )}


                {/* Conversations related to this item */}
                {user && conversations.length > 0 && (
                    <motion.section
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.2 }}
                        className="mt-6 overflow-hidden rounded-2xl bg-slate-900 p-4 text-white shadow-lg shadow-slate-900/10 sm:mt-8 sm:p-6"
                    >
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-400 text-slate-950">
                                <MessageSquare size={21} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <h2 className="text-lg font-bold text-white sm:text-xl">
                                    Conversations
                                </h2>

                                <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                                    Messages related to this item.
                                </p>
                            </div>

                            <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-white/10 px-2 text-sm font-bold text-white">
                                {conversations.length}
                            </span>
                        </div>


                        <div className="divide-y divide-white/10">
                            {conversations.map((conversation) => {
                                const unreadCount = getUnreadCount(
                                    conversation.id
                                );

                                const isLastMessageMine =
                                    conversation.lastMessageSenderId ===
                                    user.uid;

                                return (
                                    <Link
                                        key={conversation.id}
                                        to={`/messages/${conversation.id}`}
                                        className="group flex items-center gap-3 rounded-lg px-1 py-3 transition duration-200 hover:bg-white/5 sm:gap-4 sm:px-2 sm:py-4"
                                    >
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-lime-400 transition duration-200 group-hover:bg-lime-400 group-hover:text-slate-950">
                                            <MessageCircle size={19} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate text-sm font-bold text-white transition-colors duration-200 group-hover:text-lime-400">
                                                {isOwner
                                                    ? "Conversation with item requester"
                                                    : conversation.itemOwnerName ||
                                                      "Item owner"}
                                            </h3>

                                            <p className="mt-1 truncate text-xs text-slate-400">
                                                {conversation.lastMessage
                                                    ? `${isLastMessageMine ? "You: " : ""}${conversation.lastMessage}`
                                                    : "No messages yet"}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                                            {unreadCount > 0 && (
                                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-lime-400 px-1.5 text-[10px] font-black text-slate-950">
                                                    {unreadCount}
                                                </span>
                                            )}

                                            <span className="whitespace-nowrap text-[10px] text-slate-500">
                                                {formatDate(
                                                    conversation.lastMessageAt ||
                                                    conversation.updatedAt
                                                )}
                                            </span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </motion.section>
                )}
            </div>
        </div>
    );
}

export default ItemDetails;
