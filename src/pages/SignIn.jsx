
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { motion } from "motion/react";

import { ensureUserProfile } from "../utils/userProfile";

import {
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    reload,
    getIdToken,
} from "firebase/auth";

import { auth } from "../firebase";

function SignIn() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // Email and Password Sign In
    const handleSignIn = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);

            const userCredential = await signInWithEmailAndPassword(
                auth,
                email.trim(),
                password
            );

            const user = userCredential.user;

            // Refresh verification status
            await reload(user);

            if (!user.emailVerified) {
                navigate("/verify-email", { replace: true });
                return;
            }

            // Refresh token so Firestore gets the latest verified status
            await getIdToken(user, true);

            await ensureUserProfile(user);

            navigate("/");

        } catch (error) {
            console.error("Sign In Error:", error);

            if (
                error.code === "auth/invalid-credential" ||
                error.code === "auth/user-not-found" ||
                error.code === "auth/wrong-password"
            ) {
                setError("Incorrect email or password.");
            } else {
                setError(error.message || "Something went wrong. Please try again.");
            }

        } finally {
            setLoading(false);
        }
    };

    // Google Sign In
    const handleGoogleSignIn = async () => {
        try {
            setError("");
            setLoading(true);

            const provider = new GoogleAuthProvider();

            const userCredential = await signInWithPopup(auth, provider);
            const user = userCredential.user;

            await reload(user);

            if (!user.emailVerified) {
                navigate("/verify-email", { replace: true });
                return;
            }

            await getIdToken(user, true);
            await ensureUserProfile(user);

            navigate("/");

        } catch (error) {
            console.error("Google Sign In Error:", error);
            setError(error.message || "Something went wrong. Please try again.");

        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="min-h-screen bg-slate-50 px-4 py-16"
        >
            <div className="mx-auto max-w-md">

                {/* Back2U Logo */}
                <Link
                    to="/"
                    className="mb-10 flex items-center justify-center gap-2"
                >
                    <span className="text-2xl font-black tracking-tight text-slate-950">
                        Back<span className="text-lime-500">2U</span>
                    </span>
                </Link>

                {/* Sign In Card */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/50 sm:p-8">

                    <div className="mb-8 text-center">
                        <h1 className="text-3xl font-black tracking-tight text-slate-950">
                            Welcome Back!
                        </h1>

                        <p className="mt-2 text-sm text-slate-500">
                            Sign in to continue your Back2U journey.
                        </p>
                    </div>

                    {/* Email Sign In Form */}
                    <form onSubmit={handleSignIn} className="space-y-5">

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Email Address
                            </label>

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                required
                                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition-all duration-200 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Password
                            </label>

                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition-all duration-200 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100"
                            />
                        </div>

                        {error && (
                            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full cursor-pointer rounded-xl bg-lime-400 px-5 py-3.5 text-sm font-bold text-slate-950 transition-all duration-200 hover:bg-lime-500 hover:shadow-lg hover:shadow-lime-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? "Signing In..." : "Sign In"}
                        </button>
                    </form>

                    {/* Google Sign In */}
                    <div className="mt-5">

                        <div className="relative mb-5">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200"></div>
                            </div>

                            <div className="relative flex justify-center">
                                <span className="bg-white px-3 text-sm text-slate-400">
                                    Or continue with
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={loading}
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-50 hover:shadow-md disabled:opacity-60 sm:gap-3 sm:px-5"
                        >
                            <img
                                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                                alt="Google"
                                className="h-5 w-5 shrink-0"
                            />

                            <span className="whitespace-nowrap">
                                Continue with Google
                            </span>
                        </button>
                    </div>

                    {/* Sign Up Link */}
                    <p className="mt-7 whitespace-nowrap text-center text-xs text-slate-500 sm:text-sm">
                        Don't have an account?{" "}
                        <Link
                            to="/signup"
                            className="inline-block font-semibold text-lime-600 transition-colors hover:text-lime-700"
                        >
                            Create Account
                        </Link>
                    </p>

                </div>

                <p className="mt-6 text-center text-xs text-slate-400">
                    Welcome back to the Back2U campus community.
                </p>

            </div>
        </motion.div>
    );
}

export default SignIn;
