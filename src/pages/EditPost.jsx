
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
    doc,
    onSnapshot,
    serverTimestamp,
    Timestamp,
    updateDoc,
} from "firebase/firestore";

import { motion } from "motion/react";

import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    FileText,
    ImagePlus,
    LoaderCircle,
    MapPin,
    Pencil,
    Tag,
    X,
} from "lucide-react";

import { auth, db } from "../firebase";


const categories = [
    "ID Cards",
    "Bags",
    "Keys",
    "Electronics",
    "Books",
    "Accessories",
    "Clothing",
    "Other",
];

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;


// Upload an image to Cloudinary.
const uploadImageToCloudinary = async (file) => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
        throw new Error(
            "Cloudinary configuration is missing. Please check your .env file."
        );
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    const response = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error?.message || "Image upload failed. Please try again."
        );
    }

    if (!result.secure_url) {
        throw new Error("Cloudinary did not return an image URL.");
    }

    return result.secure_url;
};


// Convert Firestore date into input date format.
const getDateInputValue = (value) => {
    if (!value) return "";

    const date =
        typeof value.toDate === "function"
            ? value.toDate()
            : new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


function EditPost() {
    const { itemId } = useParams();
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const [item, setItem] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadedItemId, setLoadedItemId] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [isOwner, setIsOwner] = useState(false);

    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [location, setLocation] = useState("");
    const [itemDate, setItemDate] = useState("");

    const [savedImageUrl, setSavedImageUrl] = useState("");
    const [removeSavedImage, setRemoveSavedImage] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    const imagePreviewUrlRef = useRef(null);
    const imageInputRef = useRef(null);
    const initializedItemIdRef = useRef("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const userId = user?.uid;


    // =====================================
    // LISTEN TO FIREBASE AUTHENTICATION
    // =====================================

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            (currentUser) => {
                setUser(currentUser);
                setAuthLoading(false);
            },
            (error) => {
                console.error("Authentication error:", error);
                setAuthLoading(false);
                setErrorMessage(
                    "Unable to verify your account. Please try again."
                );
            }
        );

        return () => unsubscribe();
    }, []);


    // =====================================
    // LOAD POST AND CHECK OWNERSHIP
    // =====================================

    useEffect(() => {
        if (authLoading) return;

        if (!userId) {
            navigate("/signin", { replace: true });
            return;
        }

        if (!itemId) {
            navigate("/my-posts", { replace: true });
            return;
        }

        initializedItemIdRef.current = "";

        const unsubscribe = onSnapshot(
            doc(db, "items", itemId),
            (snapshot) => {
                if (!snapshot.exists()) {
                    setItem(null);
                    setIsOwner(false);
                    setNotFound(true);
                    setLoadedItemId(itemId);
                    setIsLoading(false);
                    return;
                }

                const itemData = {
                    id: snapshot.id,
                    ...snapshot.data(),
                };

                setItem(itemData);
                setNotFound(false);

                if (itemData.userId !== userId) {
                    setIsOwner(false);
                    setLoadedItemId(itemId);
                    setIsLoading(false);
                    return;
                }

                setIsOwner(true);

                // Initialize the form only once for this item.
                if (initializedItemIdRef.current !== snapshot.id) {
                    setTitle(itemData.title || "");
                    setCategory(itemData.category || "");
                    setDescription(itemData.description || "");
                    setLocation(itemData.location || "");
                    setItemDate(getDateInputValue(itemData.itemDate));

                    const currentImage = itemData.imageUrl || "";

                    setSavedImageUrl(currentImage);
                    setRemoveSavedImage(false);
                    setSelectedImage(null);
                    setImagePreview(currentImage);

                    initializedItemIdRef.current = snapshot.id;
                }

                setLoadedItemId(itemId);
                setIsLoading(false);
                setErrorMessage("");
            },
            (error) => {
                console.error("Edit Post loading error:", error);

                setErrorMessage(
                    "Unable to load this post. Please try again."
                );

                setLoadedItemId(itemId);
                setIsLoading(false);
            }
        );

        return () => unsubscribe();
    }, [authLoading, userId, itemId, navigate]);


    // =====================================
    // RELEASE LOCAL PREVIEW URL
    // =====================================

    useEffect(() => {
        return () => {
            if (imagePreviewUrlRef.current) {
                URL.revokeObjectURL(imagePreviewUrlRef.current);
                imagePreviewUrlRef.current = null;
            }
        };
    }, []);


    // =====================================
    // HANDLE SELECTED IMAGE
    // =====================================

    const handleImageChange = (event) => {
        const input = event.currentTarget;
        const file = input.files?.[0] || null;

        if (!file) return;

        if (!allowedImageTypes.includes(file.type)) {
            setErrorMessage("Please select a JPG, PNG or WEBP image.");
            input.value = "";
            return;
        }

        if (file.size > MAX_IMAGE_SIZE) {
            setErrorMessage("The image must be 5 MB or smaller.");
            input.value = "";
            return;
        }

        if (imagePreviewUrlRef.current) {
            URL.revokeObjectURL(imagePreviewUrlRef.current);
        }

        const previewUrl = URL.createObjectURL(file);
        imagePreviewUrlRef.current = previewUrl;

        setSelectedImage(file);
        setRemoveSavedImage(false);
        setImagePreview(previewUrl);
        setErrorMessage("");
    };


    // =====================================
    // REMOVE SELECTED OR SAVED IMAGE
    // =====================================

    const handleRemoveImage = () => {
        if (selectedImage) {
            if (imagePreviewUrlRef.current) {
                URL.revokeObjectURL(imagePreviewUrlRef.current);
                imagePreviewUrlRef.current = null;
            }

            setSelectedImage(null);
            setImagePreview(removeSavedImage ? "" : savedImageUrl);

            if (imageInputRef.current) {
                imageInputRef.current.value = "";
            }

            return;
        }

        setRemoveSavedImage(true);
        setImagePreview("");
    };


    // =====================================
    // RESTORE PREVIOUSLY SAVED IMAGE
    // =====================================

    const handleRestoreSavedImage = () => {
        setRemoveSavedImage(false);
        setImagePreview(savedImageUrl);
    };


    // =====================================
    // SAVE UPDATED POST
    // =====================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!user || !item || !isOwner) {
            setErrorMessage("You are not allowed to edit this post.");
            return;
        }

        if (
            !title.trim() ||
            !category ||
            !description.trim() ||
            !location.trim() ||
            !itemDate
        ) {
            setErrorMessage("Please complete all required fields.");
            return;
        }

        try {
            setIsSubmitting(true);
            setErrorMessage("");

            const selectedDate = new Date(`${itemDate}T12:00:00`);

            if (Number.isNaN(selectedDate.getTime())) {
                throw new Error("Please select a valid date.");
            }

            let imageUrl = removeSavedImage ? "" : savedImageUrl;

            if (selectedImage) {
                setIsUploadingImage(true);
                imageUrl = await uploadImageToCloudinary(selectedImage);
                setIsUploadingImage(false);
            }

            // Update only editable fields.
            // Keep owner, type, status and createdAt unchanged.
            await updateDoc(doc(db, "items", itemId), {
                title: title.trim(),
                category,
                description: description.trim(),
                location: location.trim(),
                itemDate: Timestamp.fromDate(selectedDate),
                imageUrl,
                updatedAt: serverTimestamp(),
            });

            navigate(`/items/${itemId}`, { replace: true });
        } catch (error) {
            console.error("Update Post Error:", error);

            if (error.code === "permission-denied") {
                setErrorMessage(
                    "You do not have permission to edit this post. Only the post owner can make changes."
                );
            } else {
                setErrorMessage(
                    error.message ||
                    "Unable to update this post. Please try again."
                );
            }
        } finally {
            setIsUploadingImage(false);
            setIsSubmitting(false);
        }
    };


    // =====================================
    // LOADING SCREEN
    // =====================================

    if (
        authLoading ||
        (Boolean(userId) &&
            (isLoading || loadedItemId !== itemId))
    ) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center">
                <LoaderCircle
                    className="animate-spin text-lime-600"
                    size={35}
                />
            </div>
        );
    }

    if (!user) return null;


    // =====================================
    // POST NOT FOUND
    // =====================================

    if (notFound || !item) {
        return (
            <section className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-16">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <AlertCircle
                        size={42}
                        className="mx-auto text-red-500"
                    />

                    <h1 className="mt-5 text-2xl font-bold text-slate-900">
                        Post not found
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        This post may have been deleted or the link may be incorrect.
                    </p>

                    <Link
                        to="/my-posts"
                        className="mt-6 inline-flex rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition duration-200 hover:bg-lime-400 hover:text-slate-950"
                    >
                        Back to My Posts
                    </Link>
                </div>
            </section>
        );
    }


    // =====================================
    // PREVENT EDITING ANOTHER USER'S POST
    // =====================================

    if (!isOwner) {
        return (
            <section className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-16">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <AlertCircle
                        size={42}
                        className="mx-auto text-amber-500"
                    />

                    <h1 className="mt-5 text-2xl font-bold text-slate-900">
                        Not your post
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        You can only edit posts created by your own account.
                    </p>

                    <Link
                        to={`/items/${itemId}`}
                        className="mt-6 inline-flex rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition duration-200 hover:bg-lime-400 hover:text-slate-950"
                    >
                        View Post
                    </Link>
                </div>
            </section>
        );
    }


    // =====================================
    // EDIT POST UI
    // =====================================

    const isFound = item.type === "found";

    return (
        <section className="min-h-screen bg-slate-100 px-5 py-16 sm:py-20">
            <div className="mx-auto max-w-3xl">

                <Link
                    to={`/items/${itemId}`}
                    className="mb-8 flex items-center gap-2 text-sm font-semibold text-slate-500 transition duration-200 hover:text-lime-700"
                >
                    <ArrowLeft size={17} />
                    Back to Post
                </Link>

                <div className="mb-8">
                    <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-lime-100 text-lime-700">
                        <Pencil size={27} />
                    </div>

                    <p className="text-xs font-black tracking-[0.2em] text-lime-700">
                        BACK2U COMMUNITY
                    </p>

                    <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                        Edit Your Post
                    </h1>

                    <p className="mt-3 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
                        Update the information in your {isFound ? "found" : "lost"} item
                        post. Your listing type and current status will remain unchanged.
                    </p>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9"
                >
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Listing type
                            </p>

                            <p
                                className={`mt-1 text-sm font-extrabold ${
                                    isFound ? "text-lime-700" : "text-red-600"
                                }`}
                            >
                                {isFound ? "Found Item" : "Lost Item"}
                            </p>
                        </div>

                        <div className="text-right">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Current status
                            </p>

                            <p className="mt-1 text-sm font-extrabold capitalize text-slate-700">
                                {item.status || "active"}
                            </p>
                        </div>
                    </div>


                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Item title */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                                <Tag size={16} />
                                Item Name
                            </label>

                            <input
                                type="text"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                maxLength={100}
                                required
                                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            />
                        </div>


                        {/* Category */}
                        <div>
                            <label className="mb-2 block text-sm font-bold text-slate-800">
                                Category
                            </label>

                            <select
                                value={category}
                                onChange={(event) => setCategory(event.target.value)}
                                required
                                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition duration-200 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            >
                                <option value="">Select a category</option>

                                {categories.map((itemCategory) => (
                                    <option
                                        key={itemCategory}
                                        value={itemCategory}
                                    >
                                        {itemCategory}
                                    </option>
                                ))}
                            </select>
                        </div>


                        {/* Description */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                                <FileText size={16} />
                                Description
                            </label>

                            <textarea
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                rows={5}
                                maxLength={1000}
                                required
                                className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            />

                            <p className="mt-2 text-right text-xs text-slate-400">
                                {description.length}/1000
                            </p>
                        </div>


                        {/* Location */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                                <MapPin size={16} />
                                Location
                            </label>

                            <input
                                type="text"
                                value={location}
                                onChange={(event) => setLocation(event.target.value)}
                                maxLength={150}
                                required
                                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            />
                        </div>


                        {/* Item date */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                                <CalendarDays size={16} />
                                {isFound ? "Date Found" : "Date Lost"}
                            </label>

                            <input
                                type="date"
                                value={itemDate}
                                onChange={(event) => setItemDate(event.target.value)}
                                required
                                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition duration-200 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            />
                        </div>


                        {/* Item image */}
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                                <ImagePlus size={17} />
                                Item Photo
                                <span className="text-xs font-normal text-slate-400">
                                    (Optional)
                                </span>
                            </label>

                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 transition duration-200 hover:border-lime-400">
                                {imagePreview ? (
                                    <div className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
                                        <img
                                            src={imagePreview}
                                            alt="Item preview"
                                            className="h-64 w-full object-contain"
                                        />
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-lime-100 text-lime-700">
                                            <ImagePlus size={27} />
                                        </div>

                                        <p className="text-sm font-semibold text-slate-700">
                                            No item photo selected
                                        </p>

                                        <p className="mt-1 text-xs text-slate-400">
                                            JPG, PNG or WEBP · Maximum 5 MB
                                        </p>
                                    </div>
                                )}

                                <input
                                    ref={imageInputRef}
                                    id="edit-item-image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageChange}
                                    className="sr-only"
                                />

                                <div className="flex flex-wrap items-center gap-3">
                                    <label
                                        htmlFor="edit-item-image"
                                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-lime-600 px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:bg-lime-700"
                                    >
                                        <ImagePlus size={17} />
                                        Change Photo
                                    </label>

                                    {imagePreview && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveImage}
                                            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-500 transition duration-200 hover:bg-red-50"
                                        >
                                            <X size={16} />
                                            Remove Photo
                                        </button>
                                    )}

                                    {!imagePreview &&
                                        removeSavedImage &&
                                        savedImageUrl &&
                                        !selectedImage && (
                                            <button
                                                type="button"
                                                onClick={handleRestoreSavedImage}
                                                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition duration-200 hover:bg-slate-100"
                                            >
                                                Undo Remove
                                            </button>
                                        )}
                                </div>

                                <p className="mt-3 text-xs text-slate-400">
                                    Leave the current photo as it is, upload a new one, or remove it.
                                </p>
                            </div>
                        </div>


                        {/* Error message */}
                        {errorMessage && (
                            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-600">
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                {errorMessage}
                            </div>
                        )}


                        {/* Form buttons */}
                        <div className="flex flex-col-reverse gap-3 sm:flex-row">
                            <Link
                                to={`/items/${itemId}`}
                                className="flex w-full items-center justify-center rounded-xl border border-slate-300 px-5 py-4 text-sm font-bold text-slate-600 transition duration-200 hover:bg-slate-50 sm:w-1/3"
                            >
                                Cancel
                            </Link>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime-600 px-5 py-4 text-sm font-bold text-white transition duration-200 hover:bg-lime-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-1"
                            >
                                {isSubmitting ? (
                                    <>
                                        <LoaderCircle
                                            size={19}
                                            className="animate-spin"
                                        />

                                        {isUploadingImage
                                            ? "Uploading Photo..."
                                            : "Saving Changes..."}
                                    </>
                                ) : (
                                    <>
                                        <Pencil size={18} />
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </motion.div>

                <p className="mt-6 text-center text-xs leading-6 text-slate-400">
                    Your original post type, owner information, post status and creation date are kept unchanged.
                </p>
            </div>
        </section>
    );
}

export default EditPost;
