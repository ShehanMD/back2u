
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { Link } from "react-router"
import { motion } from "motion/react";
import {
    LayoutDashboard,
    Package,
    Search,
    PackageCheck,
    RotateCcw,
    LoaderCircle,
    AlertCircle,
    Users,
} from "lucide-react";

import { db } from "../firebase";

function AdminDashboard() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const unsubscribe = onSnapshot(
            collection(db, "items"),
            (snapshot) => {
                const itemList = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                }));

                setItems(itemList);
                setLoading(false);
                setError("");
            },
            (err) => {
                console.error("Admin dashboard error:", err);
                setError("Unable to load dashboard statistics.");
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    const stats = [
        {
            title: "Total Posts",
            value: items.length,
            icon: Package,
            color: "bg-blue-100 text-blue-700",
        },
        {
            title: "Active Posts",
            value: items.filter((item) => item.status === "active").length,
            icon: Search,
            color: "bg-green-100 text-green-700",
        },
        {
            title: "Lost Items",
            value: items.filter((item) => item.type === "lost").length,
            icon: Package,
            color: "bg-orange-100 text-orange-700",
        },
        {
            title: "Found Items",
            value: items.filter((item) => item.type === "found").length,
            icon: PackageCheck,
            color: "bg-purple-100 text-purple-700",
        },
        {
            title: "Returned Items",
            value: items.filter((item) => item.status === "returned").length,
            icon: RotateCcw,
            color: "bg-teal-100 text-teal-700",
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-7xl">

                {/* Page Heading */}
                <div className="mb-8">
                    <div className="mb-2 flex items-center gap-2 text-lime-700">
                        <LayoutDashboard size={20} />
                        <span className="text-sm font-bold uppercase tracking-wider">
                            Administration
                        </span>
                    </div>

                    <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                        Admin Dashboard
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Manage Back2U and monitor lost and found activity.
                    </p>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="flex min-h-40 items-center justify-center">
                        <LoaderCircle
                            size={32}
                            className="animate-spin text-lime-600"
                        />
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
                        <AlertCircle size={20} />
                        <p className="text-sm font-medium">{error}</p>
                    </div>
                )}

                {/* Statistics */}
                {!loading && !error && (
                    <>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                            {stats.map((stat, index) => {
                                const Icon = stat.icon;

                                return (
                                    <motion.div
                                        key={stat.title}
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.3, delay: index * 0.06 }}
                                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium text-slate-500">
                                                    {stat.title}
                                                </p>

                                                <h2 className="mt-3 text-3xl font-extrabold text-slate-900">
                                                    {stat.value}
                                                </h2>
                                            </div>

                                            <div className={`rounded-xl p-3 ${stat.color}`}>
                                                <Icon size={23} />
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>

                        {/* Welcome Section */}
                        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                            <h2 className="text-xl font-bold text-slate-900">
                                Welcome to Back2U Administration
                            </h2>

                            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                                Use the administration panel to monitor posts and manage
                                the lost and found activities across Back2U.
                            </p>

                            <Link
                                to="/admin/posts"
                                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-lime-600 px-5 py-3 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-lime-700 hover:shadow-md"
                            >
                                <Package size={17} />
                                Manage All Posts
                            </Link>

                            <Link
                                to="/admin/users"
                                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md"
                            >
                                <Users size={17} />
                                Manage Users
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default AdminDashboard;
