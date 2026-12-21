
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { motion } from "motion/react";

import {
    onAuthStateChanged,
    sendEmailVerification,
    reload,
    getIdToken,
    signOut,
} from "firebase/auth";

import { MailCheck, Mail, RefreshCw, LogOut } from "lucide-react";

import { auth } from "../firebase";
import { ensureUserProfile } from "../utils/userProfile";

function VerifyEmail() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const navigate = useNavigate();

    // Get currently signed-in user's email
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                navigate("/signin", { replace: true });
                return;
            }

            setEmail(user.email || "");
        });

        return unsubscribe;
    }, [navigate]);

    // Resend verification email
    const handleResendEmail = async () => {
        setError("");
        setMessage("");

        const user = auth.currentUser;

        if (!user) {
            navigate("/signin", { replace: true });
            return;
        }

        try {
            setResending(true);

            await reload(user);

            if (user.emailVerified) {
                setMessage("Your email is already verified. Please check your verification status below.");
                return;
            }

            await sendEmailVerification(user);

            setMessage("Verification email sent successfully. Please check your inbox and spam folder.");

        } catch (error) {
            console.error("Resend Verification Error:", error);

            if (error.code === "auth/too-many-requests") {
                setError("Too many requests. Please wait a while before trying again.");
            } else {
                setError(error.message || "Unable to send verification email. Please try again.");
            }

        } finally {
            setResending(false);
        }
    };

    // Check whether email has been verified
    const handleCheckVerification = async () => {
        setError("");
        setMessage("");

        const user = auth.currentUser;

        if (!user) {
            navigate("/signin", { replace: true });
            return;
        }

        try {
            setLoading(true);

            // Refresh user information from Firebase
            await reload(user);

            if (!user.emailVerified) {
                setError("Your email is not verified yet. Please open the verification link sent to your email.");
                return;
            }

            // Refresh authentication token
            await getIdToken(user, true);

            // Create Firestore profile after verification
            await ensureUserProfile(user);

            setMessage("Email verified successfully! Redirecting...");

            navigate("/", { replace: true });

        } catch (error) {
            console.error("Verification Check Error:", error);
            setError(error.message || "Something went wrong. Please try again.");

        } finally {
            setLoading(false);
        }
    };

    // Sign out
    const handleSignOut = async () => {
        try {
            await signOut(auth);
            navigate("/signin", { replace: true });

        } catch (error) {
            console.error("Sign Out Error:", error);
            setError("Unable to sign out. Please try again.");
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"
        >
            <div className="w-full max-w-md">

                {/* Logo */}
                <Link to="/" className="mb-10 flex items-center justify-center">
                    <span className="text-2xl font-black tracking-tight text-slate-950">
                        Back<span className="text-lime-500">2U</span>
                    </span>
                </Link>

                {/* Verification Card */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/10 sm:p-8">

                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-100">
                        <MailCheck size={32} className="text-lime-600" />
                    </div>

                    <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                        Verify Your Email
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        We've sent a verification link to the email address below.
                        Please open that email and click the verification link to activate your Back2U account.
                    </p>

                    <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <Mail size={18} className="shrink-0 text-slate-400" />
                        <span className="break-all text-sm font-semibold text-slate-700">
                            {email || "Loading email..."}
                        </span>
                    </div>

                    <p className="mt-5 text-xs leading-5 text-slate-400">
                        Can't find the email? Please check your spam or junk folder.
                    </p>

                    {/* Error */}
                    {error && (
                        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm text-red-600">
                            {error}
                        </div>
                    )}

                    {/* Success Message */}
                    {message && (
                        <div className="mt-5 rounded-xl border border-lime-200 bg-lime-50 px-4 py-3 text-left text-sm text-lime-700">
                            {message}
                        </div>
                    )}

                    {/* Check Verification */}
                    <button
                        type="button"
                        onClick={handleCheckVerification}
                        disabled={loading}
                        className="mt-7 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 py-3.5 text-sm font-bold text-slate-950 transition-all duration-200 hover:bg-lime-500 hover:shadow-lg hover:shadow-lime-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} />

                        {loading ? "Checking..." : "I've Verified My Email"}
                    </button>

                    {/* Resend Verification Email */}
                    <button
                        type="button"
                        onClick={handleResendEmail}
                        disabled={resending}
                        className="mt-3 w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {resending ? "Sending Email..." : "Resend Verification Email"}
                    </button>

                    {/* Sign Out */}
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="mt-6 inline-flex cursor-pointer items-center justify-center gap-2 text-sm font-semibold text-slate-400 transition-colors hover:text-red-500"
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>

                </div>

                <p className="mt-6 text-center text-xs text-slate-400">
                    Secure your account and help keep the Back2U community safe.
                </p>

            </div>
        </motion.div>
    );
}

export default VerifyEmail;
