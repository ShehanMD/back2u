
import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Search,
  MapPin,
  CalendarDays,
  Pencil,
  Trash2,
  RotateCcw,
  Package,
  LoaderCircle,
  AlertCircle,
  X,
  Save,
} from "lucide-react";

import { db } from "../firebase";

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = value?.toDate
    ? value.toDate()
    : value instanceof Date
      ? value
      : null;

  if (!date) return "Date unavailable";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function getTimestamp(value) {
  if (value?.toMillis) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  return 0;
}

function ManagePosts() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "",
    location: "",
  });

  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  // Listen to all Firestore item posts in real time
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "items"),
      (snapshot) => {
        const itemList = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
        }));

        itemList.sort(
          (a, b) => getTimestamp(b.createdAt) - getTimestamp(a.createdAt)
        );

        setItems(itemList);
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Manage posts error:", err);
        setError("Unable to load posts. Please try again.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Search and filter posts
  const filteredItems = items.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      item.title?.toLowerCase().includes(search) ||
      item.description?.toLowerCase().includes(search) ||
      item.location?.toLowerCase().includes(search) ||
      item.userName?.toLowerCase().includes(search);

    const matchesType =
      typeFilter === "all" || item.type === typeFilter;

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  // Open the edit modal
  function openEdit(item) {
    setEditingItem(item);
    setEditForm({
      title: item.title || "",
      description: item.description || "",
      category: item.category || "",
      location: item.location || "",
    });
    setActionError("");
  }

  // Save edited post details
  async function handleSaveEdit(event) {
    event.preventDefault();

    if (
      !editForm.title.trim() ||
      !editForm.description.trim() ||
      !editForm.category.trim() ||
      !editForm.location.trim()
    ) {
      setActionError("Please fill in all fields.");
      return;
    }

    try {
      setSaving(true);
      setActionError("");

      await updateDoc(doc(db, "items", editingItem.id), {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category.trim(),
        location: editForm.location.trim(),
        updatedAt: serverTimestamp(),
      });

      setEditingItem(null);
    } catch (err) {
      console.error("Update post error:", err);
      setActionError("Unable to update this post. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Change post status
  async function handleStatusChange(item) {
    const newStatus =
      item.status === "returned" ? "active" : "returned";

    try {
      setProcessingId(item.id);
      setActionError("");

      await updateDoc(doc(db, "items", item.id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error("Status update error:", err);
      setActionError("Unable to update post status.");
    } finally {
      setProcessingId(null);
    }
  }

  // Delete a post
  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setProcessingId(item.id);
      setActionError("");

      await deleteDoc(doc(db, "items", item.id));
    } catch (err) {
      console.error("Delete post error:", err);
      setActionError("Unable to delete this post.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-8">
          <Link
            to="/admin"
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors duration-200 hover:text-lime-700"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>

          <p className="mb-2 text-sm font-bold uppercase tracking-wider text-lime-700">
            Administration
          </p>

          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Manage Posts
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            View, edit, update and manage all Back2U item posts.
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

            {/* Search */}
            <div className="relative md:col-span-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search posts or users..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition-all duration-200 focus:border-lime-500 focus:bg-white focus:ring-2 focus:ring-lime-100"
              />
            </div>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-all duration-200 focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
            >
              <option value="all">All Types</option>
              <option value="lost">Lost Items</option>
              <option value="found">Found Items</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-all duration-200 focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="returned">Returned</option>
            </select>
          </div>

          <p className="mt-4 text-sm text-slate-500">
            Showing{" "}
            <span className="font-bold text-slate-900">
              {filteredItems.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-900">
              {items.length}
            </span>{" "}
            posts
          </p>
        </div>

        {/* Action Error */}
        {actionError && !editingItem && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            {actionError}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex min-h-60 items-center justify-center">
            <LoaderCircle
              size={34}
              className="animate-spin text-lime-600"
            />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            <AlertCircle size={21} />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredItems.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <Package size={42} className="mx-auto text-slate-300" />

            <h3 className="mt-4 text-lg font-bold text-slate-800">
              No Posts Found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or filter options.
            </p>
          </div>
        )}

        {/* Posts Grid */}
        {!loading && !error && filteredItems.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                {/* Item Image */}
                <div className="relative flex h-48 items-center justify-center overflow-hidden bg-slate-100">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-300">
                      <Package size={45} />
                      <span className="text-xs font-medium">
                        No image available
                      </span>
                    </div>
                  )}

                  {/* Type Badge */}
                  <span
                    className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                      item.type === "lost"
                        ? "bg-orange-100 text-orange-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.type}
                  </span>

                  {/* Status Badge */}
                  <span
                    className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold capitalize ${
                      item.status === "returned"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-white text-slate-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {/* Item Information */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-lime-700">
                    {item.category}
                  </div>

                  <h3 className="line-clamp-2 text-lg font-extrabold leading-snug text-slate-950">
                    {item.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>

                  <div className="mt-4 space-y-2 border-t border-slate-200 pt-3">
                    <div className="flex items-start gap-2 text-xs text-slate-500">
                      <MapPin size={14} className="mt-0.5 shrink-0" />
                      <span className="break-words">{item.location}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays size={14} />
                      {formatDate(item.itemDate)}
                    </div>

                    <div className="break-all text-xs text-slate-500">
                      Posted by:{" "}
                      <span className="font-semibold text-slate-700">
                        {item.userName || "Unknown User"}
                      </span>
                    </div>
                  </div>

                  {/* Admin Actions */}
                  <div className="mt-auto flex flex-col gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-lime-300 hover:bg-lime-50 hover:text-lime-800"
                    >
                      <Pencil size={15} />
                      Edit Post
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(item)}
                      disabled={processingId === item.id}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime-50 px-3 py-2.5 text-sm font-semibold text-lime-800 transition-all duration-200 hover:bg-lime-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {processingId === item.id ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <RotateCcw size={15} />
                      )}
                      {item.status === "returned"
                        ? "Mark as Active"
                        : "Mark as Returned"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={processingId === item.id}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 transition-all duration-200 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 size={15} />
                      Delete Post
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-lime-700">
                  Administration
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                  Edit Post
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update the selected item's information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setActionError("");
                }}
                className="rounded-full p-2 text-slate-400 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close edit modal"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Item Title
                </label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(event) =>
                    setEditForm({ ...editForm, title: event.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Category
                </label>
                <input
                  type="text"
                  value={editForm.category}
                  onChange={(event) =>
                    setEditForm({ ...editForm, category: event.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Location
                </label>
                <input
                  type="text"
                  value={editForm.location}
                  onChange={(event) =>
                    setEditForm({ ...editForm, location: event.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={editForm.description}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      description: event.target.value,
                    })
                  }
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-lime-500 focus:ring-2 focus:ring-lime-100"
                  required
                />
              </div>

              {actionError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} />
                  {actionError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setActionError("");
                  }}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors duration-200 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-lime-600 px-5 py-3 text-sm font-bold text-white transition-all duration-200 hover:bg-lime-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default ManagePosts;
