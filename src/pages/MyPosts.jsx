import { useEffect, useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";

import {
    collection,
    onSnapshot,
    query,
    where,
} from "firebase/firestore";

import { onAuthStateChanged } from "firebase/auth";

import {
    Plus,
    MapPin,
    CalendarDays,
    PackageOpen,
    AlertCircle,
    Eye,
    Pencil,
} from "lucide-react";

import { auth, db } from "../firebase";

// Convert Firestore Timestamp into a readable date
function formatDate(value) {
    if (!value) return "Date not available";

    const date = value.toDate
        ? value.toDate()
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date not available";
    }

    return new Intl.DateTimeFormat("en", {
        year: "numeric",
        month: "short",
        day: "numeric",
    }).format(date);
}

// Get timestamp for sorting posts
function getTime(value) {
    if (!value) return 0;

    const date = value.toDate
        ? value.toDate()
        : new Date(value);

    return Number.isNaN(date.getTime())
        ? 0
        : date.getTime();
}

function MyPosts() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    // Listen to Firebase authentication state
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setAuthLoading(false);

            if (currentUser) {
                setIsLoading(true);
                setErrorMessage("");
            } else {
                setItems([]);
                setIsLoading(false);
                setErrorMessage("");
            }
        });

        return () => unsubscribe();
    }, []);

    // Load only the posts created by the logged-in user
    useEffect(() => {
        if (!user) {
            return;
        }

        const itemsQuery = query(
            collection(db, "items"),
            where("userId", "==", user.uid)
        );

        const unsubscribe = onSnapshot(
            itemsQuery,
            (snapshot) => {
                const userItems = snapshot.docs.map((document) => ({
                    id: document.id,
                    ...document.data(),
                }));

                // Show newest posts first
                userItems.sort(
                    (a, b) => getTime(b.createdAt) - getTime(a.createdAt)
                );

                setItems(userItems);
                setIsLoading(false);
            },
            (error) => {
                console.error("My Posts Error:", error);

                setErrorMessage(
                    "Unable to load your posts. Please try again."
                );

                setIsLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user]);

    // Authentication loading screen
    if (authLoading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-lime-500" />
            </div>
        );
    }

    // Require users to sign in
    if (!user) {
        return (
            <main className="flex min-h-[70vh] items-center justify-center px-5">
                <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <PackageOpen
                        size={42}
                        className="mx-auto mb-4 text-lime-500"
                    />

                    <h1 className="text-2xl font-bold text-slate-900">
                        Sign in to view your posts
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        Please sign in to see and manage the items you have posted.
                    </p>

                    <Link
                        to="/signin"
                        className="mt-6 inline-flex rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-lime-400 hover:text-slate-950"
                    >
                        Sign In
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <motion.main
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen bg-slate-50 px-4 py-10 sm:px-8 sm:py-12"
        >
            <div className="mx-auto max-w-7xl">

                {/* Page Heading */}
                <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-lime-600">
                            Your Activity
                        </p>

                        <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                            My Posts
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                            View the lost and found items you have shared with the campus community.
                        </p>
                    </div>

                    <Link
                        to="/create-post/lost"
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-lime-400 px-5 py-3 text-sm font-bold text-slate-950 transition-all duration-200 hover:-translate-y-1 hover:bg-lime-500 hover:shadow-md"
                    >
                        <Plus size={18} />
                        Create Post
                    </Link>
                </div>

                {/* Post Count */}
                {!isLoading && (
                    <div className="mb-6 text-sm font-medium text-slate-500">
                        {items.length} {items.length === 1 ? "post" : "posts"} found
                    </div>
                )}

                {/* Loading State */}
                {isLoading && (
                    <div className="flex min-h-[35vh] items-center justify-center">
                        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-lime-500" />
                    </div>
                )}

                {/* Error State */}
                {!isLoading && errorMessage && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                        <AlertCircle
                            size={30}
                            className="mx-auto mb-3 text-red-500"
                        />

                        <p className="font-semibold text-red-700">
                            {errorMessage}
                        </p>
                    </div>
                )}

                {/* Empty State */}
                {!isLoading && !errorMessage && items.length === 0 && (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                        <PackageOpen
                            size={48}
                            className="mx-auto mb-4 text-slate-300"
                        />

                        <h2 className="text-xl font-bold text-slate-900">
                            You haven't posted anything yet
                        </h2>

                        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                            When you create a lost or found item post, it will appear here.
                        </p>

                        <Link
                            to="/create-post/lost"
                            className="mt-6 inline-flex items-center gap-2 rounded-full bg-lime-400 px-5 py-3 text-sm font-bold text-slate-950 transition-all duration-200 hover:bg-lime-500"
                        >
                            <Plus size={18} />
                            Create Your First Post
                        </Link>
                    </div>
                )}

                {/* User Posts */}
                {!isLoading && !errorMessage && items.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                        {items.map((item, index) => {
                            const isLost = item.type === "lost";

                            const statusLabel =
                                item.status === "returned"
                                    ? "Returned"
                                    : item.status === "found"
                                      ? "Found"
                                      : "Active";

                            const statusClass =
                                item.status === "returned"
                                    ? "bg-blue-50 text-blue-600"
                                    : item.status === "found"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-amber-50 text-amber-700";

                            return (
                                <motion.article
                                    key={item.id}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        duration: 0.3,
                                        delay: index * 0.05,
                                    }}
                                    whileHover={{ y: -4 }}
                                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md shadow-slate-900/10 transition-all duration-200 hover:border-lime-400 hover:shadow-xl hover:shadow-slate-900/15"
                                >

                                    {/* Item Image */}
                                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">

                                        {/* Fallback Image */}
                                        <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                                            <PackageOpen
                                                size={65}
                                                strokeWidth={1.3}
                                            />
                                        </div>

                                        {/* Cloudinary Image */}
                                        {typeof item.imageUrl === "string" &&
                                            item.imageUrl.trim() !== "" && (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={`${item.title || "Item"} photo`}
                                                    loading="lazy"
                                                    decoding="async"
                                                    onError={(event) => {
                                                        event.currentTarget.style.display = "none";
                                                    }}
                                                    className="absolute inset-0 h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            )}

                                        {/* Bottom Gradient */}
                                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/20 to-transparent" />

                                        {/* Post Type Badge */}
                                        <span
                                            className={`absolute left-4 top-4 rounded-full px-4 py-2 text-[10px] font-black tracking-wider shadow-sm ${
                                                isLost
                                                    ? "bg-red-50 text-red-600"
                                                    : "bg-lime-100 text-lime-800"
                                            }`}
                                        >
                                            {isLost ? "LOST" : "FOUND"}
                                        </span>

                                        {/* Post Status Badge */}
                                        <span
                                            className={`absolute right-4 top-4 rounded-full px-3 py-2 text-[10px] font-bold shadow-sm ${statusClass}`}
                                        >
                                            {statusLabel}
                                        </span>
                                    </div>

                                    {/* Item Information */}
                                    <div className="flex flex-1 flex-col p-4">

                                        <p className="text-xs font-semibold text-slate-400">
                                            {item.category || "Uncategorized"}
                                        </p>

                                        <h2 className="mt-1 line-clamp-2 text-lg font-extrabold leading-snug text-slate-950 transition-colors duration-200 group-hover:text-lime-700">
                                            {item.title || "Untitled Item"}
                                        </h2>

                                        <p className="mt-2 line-clamp-2 min-h-[3rem] text-sm leading-6 text-slate-500">
                                            {item.description || "No description provided."}
                                        </p>

                                        {/* Location */}
                                        <div className="mt-auto flex min-w-0 items-start gap-2 border-t border-slate-200 pt-3 text-xs font-medium text-slate-500">
                                            <MapPin
                                                size={15}
                                                className="mt-0.5 shrink-0 text-lime-600"
                                            />

                                            <span className="break-words">
                                                {item.location || "Location not specified"}
                                            </span>
                                        </div>

                                        {/* Item Date */}
                                        <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                            <CalendarDays
                                                size={14}
                                                className="shrink-0"
                                            />

                                            <span>
                                                {formatDate(item.itemDate)}
                                            </span>
                                        </div>

                                        {/* Posted By */}
                                        <div className="mt-3 border-t border-slate-100 pt-3 text-xs font-medium text-slate-400">
                                            Posted by you
                                        </div>

                                        {/* View and Edit actions */}
                                        <div className="mt-4 grid grid-cols-2 gap-2">
                                            <Link
                                                to={`/items/${item.id}`}
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold text-slate-600 transition duration-200 hover:border-lime-400 hover:bg-lime-50 hover:text-lime-700"
                                            >
                                                <Eye size={15} />
                                                View Post & Requests
                                            </Link>

                                            <Link
                                                to={`/edit-post/${item.id}`}
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-lime-500 px-3 py-2.5 text-xs font-bold text-slate-950 transition duration-200 hover:-translate-y-0.5 hover:bg-lime-600 hover:shadow-sm"
                                            >
                                                <Pencil size={15} />
                                                Edit Post
                                            </Link>
                                        </div>
                                    </div>
                                </motion.article>
                            );
                        })}
                    </div>
                )}
            </div>
        </motion.main>
    );
}

export default MyPosts;