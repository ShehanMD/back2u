import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from "firebase/firestore";

import { motion } from "motion/react";
import {
  ArrowLeft,
  Search,
  PackageCheck,
  MapPin,
  CalendarDays,
  Tag,
  FileText,
  LoaderCircle,
  ImagePlus,
  X,
  Phone,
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

const normalizeSriLankanMobile = (value) => {
  const phone = value.trim().replace(/[\s()-]/g, "");

  if (/^07\d{8}$/.test(phone)) return `+94${phone.slice(1)}`;
  if (/^7\d{8}$/.test(phone)) return `+94${phone}`;
  if (/^\+947\d{8}$/.test(phone)) return phone;
  if (/^947\d{8}$/.test(phone)) return `+${phone}`;

  return "";
};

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

function CreatePost() {
  const navigate = useNavigate();
  const { type } = useParams();

  const postType = type?.toLowerCase();

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [itemDate, setItemDate] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const imagePreviewUrlRef = useRef(null);
  const imageInputRef = useRef(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreviewUrlRef.current) {
        URL.revokeObjectURL(imagePreviewUrlRef.current);
        imagePreviewUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!["lost", "found"].includes(postType)) {
      navigate("/", { replace: true });
    }
  }, [postType, navigate]);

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
    setImagePreview(previewUrl);
    setErrorMessage("");
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrlRef.current) {
      URL.revokeObjectURL(imagePreviewUrlRef.current);
      imagePreviewUrlRef.current = null;
    }

    setSelectedImage(null);
    setImagePreview("");
    setErrorMessage("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user) {
      setErrorMessage("Please sign in before creating a listing.");
      return;
    }

    if (
      !title.trim() ||
      !category ||
      !description.trim() ||
      !location.trim() ||
      !itemDate ||
      !phoneNumber.trim()
    ) {
      setErrorMessage("Please complete all fields.");
      return;
    }

    const normalizedPhone = normalizeSriLankanMobile(phoneNumber);

    if (!normalizedPhone) {
      setErrorMessage(
        "Please enter a valid Sri Lankan mobile number, e.g. 0771234567."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage("");

      const selectedDate = new Date(`${itemDate}T12:00:00`);

      if (Number.isNaN(selectedDate.getTime())) {
        throw new Error("Please select a valid date.");
      }

      let imageUrl = "";

      if (selectedImage) {
        setIsUploadingImage(true);
        imageUrl = await uploadImageToCloudinary(selectedImage);
        setIsUploadingImage(false);
      }

      const itemRef = doc(collection(db, "items"));
      const contactRef = doc(db, "itemContacts", itemRef.id);

      const batch = writeBatch(db);

      batch.set(itemRef, {
        title: title.trim(),
        description: description.trim(),
        type: postType,
        category,
        location: location.trim(),
        itemDate: Timestamp.fromDate(selectedDate),
        imageUrl,
        userId: user.uid,
        userName:
          user.displayName || user.email?.split("@")[0] || "Back2U User",
        status: "active",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(contactRef, {
        itemId: itemRef.id,
        ownerId: user.uid,
        phoneNumber: normalizedPhone,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      navigate("/items");
    } catch (error) {
      console.error("Error creating listing:", error);

      if (error.code === "permission-denied") {
        setErrorMessage(
          "You do not have permission to create this listing. Please check your account and Firestore rules."
        );
      } else {
        setErrorMessage(
          error.message || "Something went wrong. Please try again."
        );
      }
    } finally {
      setIsUploadingImage(false);
      setIsSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-lime-600" size={35} />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-16">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <Search size={40} className="mx-auto text-lime-600" />

          <h2 className="mt-5 text-2xl font-bold text-slate-950">
            Sign in required
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Please sign in to your Back2U account before creating a listing.
          </p>

          <button
            onClick={() => navigate("/signin")}
            className="mt-6 w-full rounded-xl bg-slate-950 px-5 py-3 font-semibold text-white transition duration-200 hover:bg-lime-700"
          >
            Sign In
          </button>

          <button
            onClick={() => navigate("/")}
            className="mt-3 text-sm font-semibold text-slate-500 hover:text-slate-900"
          >
            Go Back Home
          </button>
        </div>
      </section>
    );
  }

  const isFound = postType === "found";

  return (
    <section className="min-h-screen bg-slate-100 px-5 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => navigate("/")}
          className="mb-8 flex items-center gap-2 text-sm font-semibold text-slate-500 transition duration-200 hover:text-lime-700"
        >
          <ArrowLeft size={17} />
          Back to Home
        </button>

        <div className="mb-8">
          <div
            className={`mb-5 grid h-14 w-14 place-items-center rounded-2xl ${
              isFound
                ? "bg-lime-100 text-lime-700"
                : "bg-red-50 text-red-500"
            }`}
          >
            {isFound ? <PackageCheck size={28} /> : <Search size={28} />}
          </div>

          <p className="text-xs font-black tracking-[0.2em] text-lime-700">
            BACK2U COMMUNITY
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            {isFound ? "Post a Found Item" : "Report a Lost Item"}
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            {isFound
              ? "Help someone find their belongings by sharing details about the item you found."
              : "Share details about your missing item so someone in your campus community can help you find it."}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9"
        >
          <div className="mb-8">
            <label className="mb-3 block text-sm font-bold text-slate-800">
              Listing Type
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate("/create-post/lost")}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-4 text-sm font-bold transition duration-200 ${
                  !isFound
                    ? "border-red-400 bg-red-50 text-red-600"
                    : "border-slate-200 bg-white text-slate-500 hover:border-red-200"
                }`}
              >
                <Search size={19} />
                Lost Item
              </button>

              <button
                type="button"
                onClick={() => navigate("/create-post/found")}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-4 text-sm font-bold transition duration-200 ${
                  isFound
                    ? "border-lime-500 bg-lime-50 text-lime-700"
                    : "border-slate-200 bg-white text-slate-500 hover:border-lime-200"
                }`}
              >
                <PackageCheck size={19} />
                Found Item
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                <Tag size={16} />
                Item Name
              </label>

              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Black Wallet"
                maxLength={100}
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
              />
            </div>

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
                  <option key={itemCategory} value={itemCategory}>
                    {itemCategory}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                <FileText size={16} />
                Description
              </label>

              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the item. Include useful details that may help identify it..."
                rows={5}
                maxLength={1000}
                required
                className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
              />

              <p className="mt-2 text-right text-xs text-slate-400">
                {description.length}/1000
              </p>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                <MapPin size={16} />
                Location
              </label>

              <input
                type="text"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. Main Library"
                maxLength={150}
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                <Phone size={16} />
                Contact Phone Number
              </label>

              <input
                type="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="e.g. 0771234567"
                maxLength={16}
                autoComplete="tel"
                required
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-400">
                Your phone number is stored separately and can only be accessed by signed-in users.
              </p>
            </div>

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
                      alt="Selected item preview"
                      className="h-64 w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-lime-100 text-lime-700">
                      <ImagePlus size={27} />
                    </div>

                    <p className="text-sm font-semibold text-slate-700">
                      Add a photo of your item
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      JPG, PNG or WEBP · Maximum 5 MB
                    </p>
                  </div>
                )}

                <input
                  ref={imageInputRef}
                  id="item-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />

                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="item-image"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-lime-600 px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:bg-lime-700"
                  >
                    <ImagePlus size={17} />
                    {selectedImage ? "Change Photo" : "Choose Photo"}
                  </label>

                  {selectedImage && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-500 transition duration-200 hover:bg-red-50"
                    >
                      <X size={16} />
                      Remove
                    </button>
                  )}
                </div>

                {selectedImage && (
                  <p className="mt-3 break-all text-xs text-slate-500">
                    Selected: {selectedImage.name}
                  </p>
                )}
              </div>
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-600">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-4 text-sm font-bold text-white transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                isFound
                  ? "bg-lime-600 hover:bg-lime-700"
                  : "bg-red-500 hover:bg-red-600"
              }`}
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  {isUploadingImage ? "Uploading Photo..." : "Publishing..."}
                </>
              ) : isFound ? (
                "Publish Found Item"
              ) : (
                "Publish Lost Item"
              )}
            </button>
          </form>
        </motion.div>

        <p className="mt-6 text-center text-xs leading-6 text-slate-400">
          Please provide accurate information. Do not include private information
          such as passwords or identity document numbers in your listing.
        </p>
      </div>
    </section>
  );
}

export default CreatePost;