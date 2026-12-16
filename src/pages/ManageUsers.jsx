
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "motion/react";

import {
    collection,
    doc,
    onSnapshot,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";

import {
    ArrowLeft,
    Users,
    UserCheck,
    UserX,
    ShieldCheck,
    Search,
    Eye,
    Package,
    MapPin,
    CalendarDays,
    X,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    Mail,
} from "lucide-react";

import { db } from "../firebase";
import { isAdmin } from "../utils/admin";


// Convert Firestore timestamp into a readable date
function formatDate(timestamp) {
    if (!timestamp) return "Not available";

    const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}


// Get initials for users without profile photos
function getInitials(name) {
    if (!name) return "U";

    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
}


// Convert Firestore timestamp into milliseconds for sorting
function getTime(timestamp) {
    if (!timestamp) return 0;

    if (typeof timestamp.toMillis === "function") {
        return timestamp.toMillis();
    }

    return new Date(timestamp).getTime() || 0;
}


function ManageUsers() {

    // Users and posts
    const [users, setUsers] = useState([]);
    const [items, setItems] = useState([]);

    // Loading states
    const [usersLoading, setUsersLoading] = useState(true);
    const [itemsLoading, setItemsLoading] = useState(true);

    // Error states
    const [usersError, setUsersError] = useState("");
    const [itemsError, setItemsError] = useState("");

    // Search and filters
    const [searchTerm, setSearchTerm] = useState("");
    const [filter, setFilter] = useState("all");

    // User activity modal
    const [selectedUser, setSelectedUser] = useState(null);

    // Suspend / activate states
    const [updatingUserId, setUpdatingUserId] = useState(null);
    const [actionMessage, setActionMessage] = useState("");
    const [actionError, setActionError] = useState("");


    // ======================================
    // LOAD USERS AND ITEMS FROM FIRESTORE
    // ======================================

    useEffect(() => {

        // Listen to all registered user profiles
        const unsubscribeUsers = onSnapshot(
            collection(db, "users"),

            (snapshot) => {
                const usersList = snapshot.docs.map((document) => ({
                    id: document.id,
                    ...document.data(),
                }));

                setUsers(usersList);
                setUsersLoading(false);
                setUsersError("");
            },

            (error) => {
                console.error("Users Loading Error:", error);
                setUsersError("Unable to load users. Please check your permissions.");
                setUsersLoading(false);
            }
        );


        // Listen to all item posts
        const unsubscribeItems = onSnapshot(
            collection(db, "items"),

            (snapshot) => {
                const itemsList = snapshot.docs.map((document) => ({
                    id: document.id,
                    ...document.data(),
                }));

                setItems(itemsList);
                setItemsLoading(false);
                setItemsError("");
            },

            (error) => {
                console.error("Items Loading Error:", error);
                setItemsError("Unable to load user activity.");
                setItemsLoading(false);
            }
        );


        // Stop both listeners when leaving the page
        return () => {
            unsubscribeUsers();
            unsubscribeItems();
        };

    }, []);


    // ======================================
    // CALCULATE USER STATISTICS
    // ======================================

    const statistics = useMemo(() => {

        return {
            total: users.length,

            active: users.filter(
                (user) => user.isDisabled !== true
            ).length,

            suspended: users.filter(
                (user) => user.isDisabled === true
            ).length,

            admins: users.filter(
                (user) => isAdmin({ uid: user.id })
            ).length,
        };

    }, [users]);


    // ======================================
    // CALCULATE EACH USER'S POST ACTIVITY
    // ======================================

    const activityByUser = useMemo(() => {

        const activity = {};

        items.forEach((item) => {

            if (!item.userId) return;

            if (!activity[item.userId]) {
                activity[item.userId] = {
                    total: 0,
                    lost: 0,
                    found: 0,
                    returned: 0,
                };
            }

            activity[item.userId].total += 1;

            if (item.type === "lost") {
                activity[item.userId].lost += 1;
            }

            if (item.type === "found") {
                activity[item.userId].found += 1;
            }

            if (item.status === "returned") {
                activity[item.userId].returned += 1;
            }

        });

        return activity;

    }, [items]);


    // ======================================
    // SEARCH AND FILTER USERS
    // ======================================

    const filteredUsers = useMemo(() => {

        const search = searchTerm.trim().toLowerCase();

        return users
            .filter((user) => {

                const name = user.displayName || "";
                const email = user.email || "";

                const matchesSearch =
                    name.toLowerCase().includes(search) ||
                    email.toLowerCase().includes(search);

                const adminAccount = isAdmin({ uid: user.id });

                let matchesFilter = true;

                if (filter === "active") {
                    matchesFilter = user.isDisabled !== true;
                }

                if (filter === "suspended") {
                    matchesFilter = user.isDisabled === true;
                }

                if (filter === "admins") {
                    matchesFilter = adminAccount;
                }

                return matchesSearch && matchesFilter;

            })
            .sort(
                (a, b) => getTime(b.createdAt) - getTime(a.createdAt)
            );

    }, [users, searchTerm, filter]);


    // ======================================
    // SUSPEND OR ACTIVATE A USER
    // ======================================

    const handleToggleStatus = async (user) => {

        // Never allow an admin account to be suspended here
        if (isAdmin({ uid: user.id })) {
            setActionError("Administrator accounts cannot be suspended here.");
            return;
        }

        const currentlyDisabled = user.isDisabled === true;
        const newStatus = !currentlyDisabled;

        const userName = user.displayName || user.email || "this user";

        const confirmed = window.confirm(
            newStatus
                ? `Are you sure you want to suspend ${userName}?`
                : `Are you sure you want to activate ${userName}?`
        );

        if (!confirmed) return;

        try {

            setUpdatingUserId(user.id);
            setActionMessage("");
            setActionError("");

            await updateDoc(
                doc(db, "users", user.id),
                {
                    isDisabled: newStatus,
                    updatedAt: serverTimestamp(),
                }
            );

            setActionMessage(
                newStatus
                    ? `${userName} has been suspended successfully.`
                    : `${userName} has been activated successfully.`
            );

        } catch (error) {

            console.error("User Status Update Error:", error);

            setActionError(
                "Unable to update user status. Please try again."
            );

        } finally {
            setUpdatingUserId(null);
        }
    };


    // ======================================
    // SELECTED USER'S POSTS
    // ======================================

    const selectedUserPosts = selectedUser
        ? items
            .filter((item) => item.userId === selectedUser.id)
            .sort(
                (a, b) => getTime(b.createdAt) - getTime(a.createdAt)
            )
        : [];

    const selectedUserActivity = selectedUser
        ? activityByUser[selectedUser.id] || {
            total: 0,
            lost: 0,
            found: 0,
            returned: 0,
        }
        : null;


    const loading = usersLoading || itemsLoading;


    return (
        <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">

            <div className="mx-auto max-w-7xl">

                {/* ================================== */}
                {/* HEADER */}
                {/* ================================== */}

                <Link
                    to="/admin"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors duration-200 hover:text-lime-700"
                >
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </Link>


                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mb-8"
                >
                    <div className="flex items-center gap-3">

                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-100 text-lime-700">
                            <Users size={25} />
                        </div>

                        <div>
                            <h1 className="text-3xl font-black tracking-tight text-slate-950">
                                Manage Users
                            </h1>

                            <p className="mt-1 text-sm text-slate-500">
                                Manage registered Back2U users and their activities.
                            </p>
                        </div>

                    </div>
                </motion.div>


                {/* ================================== */}
                {/* STATISTICS */}
                {/* ================================== */}

                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    {[
                        {
                            label: "Total Users",
                            value: statistics.total,
                            icon: Users,
                            color: "bg-blue-50 text-blue-600",
                        },
                        {
                            label: "Active Users",
                            value: statistics.active,
                            icon: UserCheck,
                            color: "bg-green-50 text-green-600",
                        },
                        {
                            label: "Suspended Users",
                            value: statistics.suspended,
                            icon: UserX,
                            color: "bg-red-50 text-red-600",
                        },
                        {
                            label: "Administrators",
                            value: statistics.admins,
                            icon: ShieldCheck,
                            color: "bg-lime-50 text-lime-700",
                        },
                    ].map((stat, index) => {

                        const Icon = stat.icon;

                        return (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    delay: index * 0.05,
                                }}
                                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                            >

                                <div className="flex items-center justify-between">

                                    <div>
                                        <p className="text-sm font-medium text-slate-500">
                                            {stat.label}
                                        </p>

                                        <h2 className="mt-2 text-3xl font-black text-slate-950">
                                            {stat.value}
                                        </h2>
                                    </div>

                                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}>
                                        <Icon size={23} />
                                    </div>

                                </div>

                            </motion.div>
                        );

                    })}

                </div>


                {/* ================================== */}
                {/* ACTION MESSAGES */}
                {/* ================================== */}

                {actionMessage && (
                    <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        <CheckCircle2 size={18} />
                        {actionMessage}
                    </div>
                )}

                {actionError && (
                    <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                        <AlertCircle size={18} />
                        {actionError}
                    </div>
                )}


                {/* ================================== */}
                {/* SEARCH */}
                {/* ================================== */}

                <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

                    <div className="relative">

                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search users by name or email..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition-all duration-200 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                        />

                    </div>


                    {/* Filters */}
                    <div className="mt-4 flex flex-wrap gap-2">

                        {[
                            { value: "all", label: "All Users" },
                            { value: "active", label: "Active" },
                            { value: "suspended", label: "Suspended" },
                            { value: "admins", label: "Admins" },
                        ].map((option) => (

                            <button
                                key={option.value}
                                type="button"
                                onClick={() => setFilter(option.value)}
                                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                                    filter === option.value
                                        ? "bg-lime-400 text-slate-950 shadow-sm"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                {option.label}
                            </button>

                        ))}

                    </div>

                </div>


                {/* ================================== */}
                {/* USERS LIST */}
                {/* ================================== */}

                {usersError && (
                    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                        {usersError}
                    </div>
                )}

                {itemsError && (
                    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                        {itemsError}
                    </div>
                )}


                {loading ? (

                    <div className="flex min-h-64 items-center justify-center">
                        <LoaderCircle
                            size={35}
                            className="animate-spin text-lime-600"
                        />
                    </div>

                ) : filteredUsers.length === 0 ? (

                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">

                        <Users size={40} className="mx-auto text-slate-300" />

                        <h3 className="mt-4 text-lg font-bold text-slate-800">
                            No Users Found
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Try changing your search or filter.
                        </p>

                    </div>

                ) : (

                    <div className="space-y-4">

                        {filteredUsers.map((user) => {

                            const activity = activityByUser[user.id] || {
                                total: 0,
                                lost: 0,
                                found: 0,
                                returned: 0,
                            };

                            const adminAccount = isAdmin({ uid: user.id });
                            const suspended = user.isDisabled === true;
                            const updating = updatingUserId === user.id;

                            return (

                                <motion.div
                                    layout
                                    key={user.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md"
                                >

                                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

                                        {/* User details */}
                                        <div className="flex min-w-0 items-center gap-4">

                                            {user.photoURL ? (

                                                <img
                                                    src={user.photoURL}
                                                    alt={user.displayName || "User"}
                                                    referrerPolicy="no-referrer"
                                                    className="h-14 w-14 shrink-0 rounded-full border border-slate-200 object-cover"
                                                />

                                            ) : (

                                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-lime-100 text-lg font-bold text-lime-700">
                                                    {getInitials(user.displayName)}
                                                </div>

                                            )}


                                            <div className="min-w-0">

                                                <div className="flex flex-wrap items-center gap-2">

                                                    <h3 className="truncate font-bold text-slate-900">
                                                        {user.displayName || "Unnamed User"}
                                                    </h3>

                                                    {adminAccount && (
                                                        <span className="rounded-full bg-lime-100 px-2.5 py-1 text-xs font-bold text-lime-700">
                                                            Admin
                                                        </span>
                                                    )}

                                                    {suspended && (
                                                        <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-600">
                                                            Suspended
                                                        </span>
                                                    )}

                                                </div>


                                                <p className="mt-1 flex items-center gap-2 truncate text-sm text-slate-500">
                                                    <Mail size={14} className="shrink-0" />
                                                    {user.email || "No email available"}
                                                </p>


                                                <p className="mt-1 text-xs text-slate-400">
                                                    Joined {formatDate(user.createdAt)}
                                                </p>

                                            </div>

                                        </div>


                                        {/* User activity summary */}
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[360px]">

                                            <div className="rounded-xl bg-slate-50 p-3 text-center">
                                                <p className="text-xl font-black text-slate-900">
                                                    {activity.total}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    Total Posts
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-red-50 p-3 text-center">
                                                <p className="text-xl font-black text-red-600">
                                                    {activity.lost}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    Lost
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-green-50 p-3 text-center">
                                                <p className="text-xl font-black text-green-600">
                                                    {activity.found}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    Found
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-blue-50 p-3 text-center">
                                                <p className="text-xl font-black text-blue-600">
                                                    {activity.returned}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    Returned
                                                </p>
                                            </div>

                                        </div>


                                        {/* User actions */}
                                        <div className="flex shrink-0 flex-wrap gap-2">

                                            <button
                                                type="button"
                                                onClick={() => setSelectedUser(user)}
                                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-lime-300 hover:bg-lime-50 hover:text-lime-700 sm:flex-none"
                                            >
                                                <Eye size={16} />
                                                View Activity
                                            </button>


                                            {adminAccount ? (

                                                <span className="inline-flex items-center justify-center gap-2 rounded-xl bg-lime-50 px-4 py-2.5 text-sm font-semibold text-lime-700">
                                                    <ShieldCheck size={16} />
                                                    Protected
                                                </span>

                                            ) : (

                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(user)}
                                                    disabled={updating}
                                                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${
                                                        suspended
                                                            ? "bg-green-100 text-green-700 hover:bg-green-200"
                                                            : "bg-red-50 text-red-600 hover:bg-red-100"
                                                    }`}
                                                >

                                                    {updating ? (
                                                        <LoaderCircle size={16} className="animate-spin" />
                                                    ) : suspended ? (
                                                        <UserCheck size={16} />
                                                    ) : (
                                                        <UserX size={16} />
                                                    )}

                                                    {updating
                                                        ? "Updating..."
                                                        : suspended
                                                            ? "Activate"
                                                            : "Suspend"
                                                    }

                                                </button>

                                            )}

                                        </div>

                                    </div>

                                </motion.div>

                            );

                        })}

                    </div>

                )}

            </div>


            {/* ================================== */}
            {/* USER ACTIVITY MODAL */}
            {/* ================================== */}

            <AnimatePresence>

                {selectedUser && (

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
                        onClick={() => setSelectedUser(null)}
                    >

                        <motion.div
                            initial={{ opacity: 0, y: 20, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 15, scale: 0.97 }}
                            transition={{ duration: 0.2 }}
                            onClick={(e) => e.stopPropagation()}
                            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
                        >

                            {/* Modal header */}
                            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">

                                <div>
                                    <h2 className="text-xl font-black text-slate-900">
                                        User Activity
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Posts published by this user.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedUser(null)}
                                    className="rounded-xl p-2 text-slate-500 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <X size={21} />
                                </button>

                            </div>


                            <div className="p-6">

                                {/* Selected user */}
                                <div className="flex items-center gap-4">

                                    {selectedUser.photoURL ? (

                                        <img
                                            src={selectedUser.photoURL}
                                            alt=""
                                            referrerPolicy="no-referrer"
                                            className="h-14 w-14 rounded-full object-cover"
                                        />

                                    ) : (

                                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-lime-100 text-lg font-bold text-lime-700">
                                            {getInitials(selectedUser.displayName)}
                                        </div>

                                    )}

                                    <div>
                                        <h3 className="font-bold text-slate-900">
                                            {selectedUser.displayName || "Unnamed User"}
                                        </h3>

                                        <p className="text-sm text-slate-500">
                                            {selectedUser.email}
                                        </p>
                                    </div>

                                </div>


                                {/* Activity statistics */}
                                <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">

                                    {[
                                        { label: "Total Posts", value: selectedUserActivity.total },
                                        { label: "Lost", value: selectedUserActivity.lost },
                                        { label: "Found", value: selectedUserActivity.found },
                                        { label: "Returned", value: selectedUserActivity.returned },
                                    ].map((stat) => (

                                        <div
                                            key={stat.label}
                                            className="rounded-xl bg-slate-50 p-4 text-center"
                                        >
                                            <p className="text-2xl font-black text-slate-900">
                                                {stat.value}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {stat.label}
                                            </p>
                                        </div>

                                    ))}

                                </div>


                                {/* User posts */}
                                <h3 className="mb-4 font-bold text-slate-900">
                                    Published Posts
                                </h3>


                                {selectedUserPosts.length === 0 ? (

                                    <div className="rounded-2xl bg-slate-50 px-5 py-10 text-center">

                                        <Package size={35} className="mx-auto text-slate-300" />

                                        <p className="mt-3 text-sm font-semibold text-slate-600">
                                            No posts found
                                        </p>

                                        <p className="mt-1 text-xs text-slate-400">
                                            This user has not published any items yet.
                                        </p>

                                    </div>

                                ) : (

                                    <div className="space-y-3">

                                        {selectedUserPosts.map((item) => (

                                            <div
                                                key={item.id}
                                                className="flex items-center gap-4 rounded-xl border border-slate-200 p-3"
                                            >

                                                {item.imageUrl ? (

                                                    <img
                                                        src={item.imageUrl}
                                                        alt={item.title}
                                                        className="h-16 w-16 shrink-0 rounded-lg object-cover"
                                                    />

                                                ) : (

                                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                                        <Package size={25} />
                                                    </div>

                                                )}


                                                <div className="min-w-0 flex-1">

                                                    <div className="flex flex-wrap items-center gap-2">

                                                        <h4 className="truncate text-sm font-bold text-slate-900">
                                                            {item.title}
                                                        </h4>

                                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                            item.type === "lost"
                                                                ? "bg-red-50 text-red-600"
                                                                : "bg-green-50 text-green-700"
                                                        }`}>
                                                            {item.type}
                                                        </span>

                                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                            item.status === "returned"
                                                                ? "bg-blue-50 text-blue-600"
                                                                : "bg-slate-100 text-slate-600"
                                                        }`}>
                                                            {item.status}
                                                        </span>

                                                    </div>


                                                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                                                        <MapPin size={12} />
                                                        {item.location || "Location unavailable"}
                                                    </p>


                                                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                                                        <CalendarDays size={12} />
                                                        Posted {formatDate(item.createdAt)}
                                                    </p>

                                                </div>

                                            </div>

                                        ))}

                                    </div>

                                )}

                            </div>

                        </motion.div>

                    </motion.div>

                )}

            </AnimatePresence>

        </div>
    );
}

export default ManageUsers;
