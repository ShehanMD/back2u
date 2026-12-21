
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

import defaultUser from "../assets/user.png";

import {
    ArrowUpRight,
    ClipboardList,
    ChevronDown,
    LogOut,
    MessageCircle,
    Bell,
    X,
} from "lucide-react";

import { Link, useNavigate } from "react-router";

import { onAuthStateChanged, signOut } from "firebase/auth";

import {
    collection,
    doc,
    onSnapshot,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";

import { auth, db } from "../firebase";


const navLinks = [
    { label: "Home", to: "/" },
    { label: "Lost & Found", to: "/items" },
    { label: "How it works", to: "/#how-it-works" },
    { label: "About us", to: "/#about-us" },
];

const mobileNavLinks = [
    { label: "Home", to: "/" },
    { label: "Explore Items", to: "/items" },
    { label: "How it works", to: "/#how-it-works" },
    { label: "About us", to: "/#about-us" },
];


function formatNotificationDate(timestamp) {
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


function Navbar() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const [menuOpen, setMenuOpen] = useState(false);

    // Notifications
    const [notifications, setNotifications] = useState([]);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notificationError, setNotificationError] = useState("");

    const navigate = useNavigate();
    const userId = user?.uid;


    // =====================================
    // CHECK AUTHENTICATION STATE
    // =====================================

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {
                setUser(currentUser);
                setAuthLoading(false);

                // Clear notifications when the authentication changes.
                setNotifications([]);
                setNotificationError("");
            },
            (error) => {
                console.error("Navbar Authentication Error:", error);
                setAuthLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);


    // =====================================
    // LOAD NOTIFICATIONS IN REAL TIME
    // =====================================

    useEffect(() => {
        if (!userId) return;

        const notificationsQuery = query(
            collection(db, "notifications"),
            where("recipientId", "==", userId)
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

                // Newest notifications first.
                notificationList.sort((a, b) => {
                    const timeA = a.createdAt?.toMillis?.() || 0;
                    const timeB = b.createdAt?.toMillis?.() || 0;

                    return timeB - timeA;
                });

                setNotifications(notificationList);
                setNotificationError("");
            },
            (error) => {
                console.error("Navbar Notification Error:", error);
                setNotificationError("Unable to load notifications.");
            }
        );

        return () => unsubscribe();
    }, [userId]);


    // =====================================
    // UNREAD COUNTS
    // =====================================

    const unreadNotifications = notifications.filter(
        (notification) => notification.isRead === false
    );

    const unreadNotificationCount = unreadNotifications.length;

    const unreadMessageCount = unreadNotifications.filter(
        (notification) => notification.type === "new_message"
    ).length;


    // =====================================
    // OPEN NOTIFICATION
    // =====================================

    const handleOpenNotification = async (notification) => {
        try {
            // Mark as read.
            if (!notification.isRead) {
                await updateDoc(
                    doc(db, "notifications", notification.id),
                    {
                        isRead: true,
                        readAt: serverTimestamp(),
                    }
                );
            }
        } catch (error) {
            console.error("Notification Read Error:", error);
        }

        setNotificationsOpen(false);

        // Navigate based on notification type.
        if (
            notification.type === "new_message" &&
            notification.conversationId
        ) {
            navigate(`/messages/${notification.conversationId}`);
        } else if (notification.itemId) {
            navigate(`/items/${notification.itemId}`);
        }
    };


    // =====================================
    // SIGN OUT
    // =====================================

    const handleSignOut = async () => {
        try {
            await signOut(auth);

            setMenuOpen(false);
            setNotificationsOpen(false);

            navigate("/");
        } catch (error) {
            console.error("Sign Out Error:", error);
        }
    };


    // =====================================
    // NAVBAR UI
    // =====================================

    return (
        <motion.header
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl"
        >
            <div className="mx-auto max-w-7xl px-5 sm:px-8">

                {/* ================================= */}
                {/* TOP NAVBAR ROW */}
                {/* ================================= */}

                <div className="flex items-center justify-between py-3 sm:py-4">

                    {/* Brand Logo */}
                    <Link
                        to="/"
                        className="flex shrink-0 items-center gap-2.5"
                    >
                        <span className="text-2xl font-black tracking-tight text-slate-950">
                            Back<span className="text-lime-500">2U</span>
                        </span>
                    </Link>


                    {/* Desktop Navigation Links */}
                    <nav className="hidden items-center gap-8 md:flex">
                        {navLinks.map((link) => (
                            <motion.div
                                key={link.label}
                                whileHover={{ y: -2 }}
                                transition={{ duration: 0.18 }}
                            >
                                <Link
                                    to={link.to}
                                    className="text-sm font-medium text-slate-600 transition-colors duration-200 hover:text-slate-950"
                                >
                                    {link.label}
                                </Link>
                            </motion.div>
                        ))}
                    </nav>


                    {/* Right Side Actions */}
                    <div className="flex items-center gap-2 sm:gap-3">

                        {/* Explore Button */}
                        <motion.div
                            whileHover={{ scale: 1.04, y: -2 }}
                            whileTap={{ scale: 0.96 }}
                            transition={{
                                duration: 0.2,
                                ease: "easeOut",
                            }}
                            className="hidden sm:block"
                        >
                            <Link
                                to="/items"
                                className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-lime-300 hover:text-slate-950"
                            >
                                Explore Items
                                <ArrowUpRight size={16} />
                            </Link>
                        </motion.div>


                        {/* Authentication Section */}
                        {!authLoading && (
                            <>
                                {!user ? (
                                    /* User is NOT logged in */
                                    <div className="flex items-center gap-2">
                                        <Link
                                            to="/signin"
                                            className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:text-lime-600"
                                        >
                                            Sign In
                                        </Link>

                                        <Link
                                            to="/signup"
                                            className="rounded-full bg-lime-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all duration-200 hover:bg-lime-500 hover:shadow-md"
                                        >
                                            Sign Up
                                        </Link>
                                    </div>
                                ) : (
                                    <>
                                        {/* Messages Link */}
                                        <Link
                                            to="/messages"
                                            className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors duration-200 hover:bg-lime-50 hover:text-lime-700"
                                            aria-label="Messages"
                                        >
                                            <MessageCircle size={21} />

                                            {unreadMessageCount > 0 && (
                                                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                                                    {unreadMessageCount > 9
                                                        ? "9+"
                                                        : unreadMessageCount}
                                                </span>
                                            )}
                                        </Link>


                                        {/* Notification Bell */}
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setNotificationsOpen(
                                                        !notificationsOpen
                                                    );
                                                    setMenuOpen(false);
                                                }}
                                                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors duration-200 hover:bg-lime-50 hover:text-lime-700"
                                                aria-label="Notifications"
                                            >
                                                <Bell size={21} />

                                                {unreadNotificationCount > 0 && (
                                                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                                                        {unreadNotificationCount > 9
                                                            ? "9+"
                                                            : unreadNotificationCount}
                                                    </span>
                                                )}
                                            </button>


                                            {/* Notification Dropdown */}
                                            <AnimatePresence>
                                                {notificationsOpen && (
                                                    <motion.div
                                                        initial={{
                                                            opacity: 0,
                                                            y: 10,
                                                            scale: 0.97,
                                                        }}
                                                        animate={{
                                                            opacity: 1,
                                                            y: 0,
                                                            scale: 1,
                                                        }}
                                                        exit={{
                                                            opacity: 0,
                                                            y: 10,
                                                            scale: 0.97,
                                                        }}
                                                        transition={{
                                                            duration: 0.18,
                                                        }}
                                                        className="absolute right-0 mt-3 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
                                                    >
                                                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                                                            <div>
                                                                <h3 className="font-bold text-slate-900">
                                                                    Notifications
                                                                </h3>

                                                                <p className="mt-0.5 text-xs text-slate-400">
                                                                    {unreadNotificationCount} unread
                                                                </p>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setNotificationsOpen(false)
                                                                }
                                                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                                                aria-label="Close notifications"
                                                            >
                                                                <X size={17} />
                                                            </button>
                                                        </div>


                                                        <div className="max-h-[380px] overflow-y-auto">
                                                            {notificationError && (
                                                                <p className="p-4 text-sm text-red-600">
                                                                    {notificationError}
                                                                </p>
                                                            )}


                                                            {!notificationError &&
                                                                notifications.length === 0 && (
                                                                    <div className="px-5 py-10 text-center">
                                                                        <Bell
                                                                            size={30}
                                                                            className="mx-auto text-slate-300"
                                                                        />

                                                                        <p className="mt-3 text-sm font-semibold text-slate-700">
                                                                            No notifications yet
                                                                        </p>

                                                                        <p className="mt-1 text-xs text-slate-400">
                                                                            We'll let you know when something happens.
                                                                        </p>
                                                                    </div>
                                                                )}


                                                            {!notificationError &&
                                                                notifications.slice(0, 10).map(
                                                                    (notification) => (
                                                                        <button
                                                                            key={notification.id}
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleOpenNotification(
                                                                                    notification
                                                                                )
                                                                            }
                                                                            className={`flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors duration-150 hover:bg-slate-50 ${
                                                                                !notification.isRead
                                                                                    ? "bg-lime-50/40"
                                                                                    : ""
                                                                            }`}
                                                                        >
                                                                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-100 text-lime-700">
                                                                                {notification.type === "new_message" ? (
                                                                                    <MessageCircle size={17} />
                                                                                ) : (
                                                                                    <Bell size={17} />
                                                                                )}
                                                                            </div>

                                                                            <div className="min-w-0 flex-1">
                                                                                <div className="flex items-start justify-between gap-2">
                                                                                    <p className="text-sm font-semibold text-slate-800">
                                                                                        {notification.title}
                                                                                    </p>

                                                                                    {!notification.isRead && (
                                                                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-lime-500" />
                                                                                    )}
                                                                                </div>

                                                                                <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                                                                                    {notification.message}
                                                                                </p>

                                                                                <p className="mt-1.5 text-[10px] text-slate-400">
                                                                                    {formatNotificationDate(
                                                                                        notification.createdAt
                                                                                    )}
                                                                                </p>
                                                                            </div>
                                                                        </button>
                                                                    )
                                                                )}
                                                        </div>


                                                        <div className="border-t border-slate-100 p-3">
                                                            <Link
                                                                to="/messages"
                                                                onClick={() =>
                                                                    setNotificationsOpen(false)
                                                                }
                                                                className="block rounded-lg bg-slate-50 py-2.5 text-center text-xs font-semibold text-slate-600 transition-colors hover:bg-lime-50 hover:text-lime-700"
                                                            >
                                                                Open Messages
                                                            </Link>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>


                                        {/* Profile Dropdown */}
                                        <div className="relative">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMenuOpen(!menuOpen);
                                                    setNotificationsOpen(false);
                                                }}
                                                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 transition-all hover:border-lime-400 hover:bg-lime-50"
                                            >
                                                <img
                                                    src={user.photoURL || defaultUser}
                                                    alt="User Profile"
                                                    referrerPolicy="no-referrer"
                                                    onError={(event) => {
                                                        event.currentTarget.onerror = null;
                                                        event.currentTarget.src = defaultUser;
                                                    }}
                                                    className="h-8 w-8 rounded-full border border-slate-200 object-cover"
                                                />

                                                <span className="hidden max-w-28 truncate text-sm font-semibold text-slate-700 sm:block">
                                                    {user.displayName ||
                                                        user.email?.split("@")[0]}
                                                </span>

                                                <ChevronDown
                                                    size={16}
                                                    className={`text-slate-500 transition-transform duration-200 ${
                                                        menuOpen ? "rotate-180" : ""
                                                    }`}
                                                />
                                            </button>


                                            {/* Dropdown Menu */}
                                            <AnimatePresence>
                                                {menuOpen && (
                                                    <motion.div
                                                        initial={{
                                                            opacity: 0,
                                                            y: 10,
                                                            scale: 0.95,
                                                        }}
                                                        animate={{
                                                            opacity: 1,
                                                            y: 0,
                                                            scale: 1,
                                                        }}
                                                        exit={{
                                                            opacity: 0,
                                                            y: 10,
                                                            scale: 0.95,
                                                        }}
                                                        transition={{
                                                            duration: 0.18,
                                                        }}
                                                        className="absolute right-0 mt-3 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10"
                                                    >
                                                        <Link
                                                            to="/my-posts"
                                                            onClick={() =>
                                                                setMenuOpen(false)
                                                            }
                                                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-lime-50 hover:text-slate-950"
                                                        >
                                                            <ClipboardList size={18} />
                                                            My Posts
                                                        </Link>

                                                        <div className="my-1 border-t border-slate-100" />

                                                        <button
                                                            type="button"
                                                            onClick={handleSignOut}
                                                            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                                                        >
                                                            <LogOut size={18} />
                                                            Sign Out
                                                        </button>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>


                {/* ================================= */}
                {/* MOBILE NAVIGATION ROW */}
                {/* Visible whether logged in or out */}
                {/* ================================= */}

                <nav className="flex items-center justify-between gap-4 overflow-x-auto border-t border-slate-100 py-3 md:hidden">
                    {mobileNavLinks.map((link) => (
                        <Link
                            key={link.label}
                            to={link.to}
                            className="shrink-0 whitespace-nowrap text-xs font-semibold text-slate-600 transition-colors duration-200 hover:text-lime-600"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </motion.header>
    );
}

export default Navbar;
