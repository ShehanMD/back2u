
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, X } from "lucide-react";

import { auth, db } from "../firebase";

function UserStatusGuard() {

    const [notice, setNotice] = useState("");

    useEffect(() => {

        let profileUnsubscribe = null;

        const authUnsubscribe = onAuthStateChanged(auth, (user) => {

            // Stop listening to the previous user's profile
            if (profileUnsubscribe) {
                profileUnsubscribe();
                profileUnsubscribe = null;
            }

            if (!user) return;

            setNotice("");

            let suspensionHandled = false;

            // Listen to the current user's profile
            profileUnsubscribe = onSnapshot(
                doc(db, "users", user.uid),

                async (snapshot) => {

                    if (!snapshot.exists()) return;

                    const userData = snapshot.data();

                    if (
                        userData.isDisabled === true &&
                        !suspensionHandled
                    ) {

                        suspensionHandled = true;

                        setNotice(
                            "Your Back2U account has been suspended. Please contact an administrator."
                        );

                        try {
                            await signOut(auth);
                        } catch (error) {
                            console.error("Suspension Sign Out Error:", error);
                        }
                    }
                },

                (error) => {
                    console.error("User Status Error:", error);
                }
            );
        });


        return () => {
            authUnsubscribe();

            if (profileUnsubscribe) {
                profileUnsubscribe();
            }
        };

    }, []);


    return (
        <AnimatePresence>

            {notice && (
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    className="fixed bottom-5 left-4 right-4 z-[100] mx-auto flex max-w-xl items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 shadow-xl"
                    role="alert"
                >

                    <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={21} />

                    <p className="flex-1 text-sm font-medium text-slate-700">
                        {notice}
                    </p>

                    <button
                        type="button"
                        onClick={() => setNotice("")}
                        className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>

                </motion.div>
            )}

        </AnimatePresence>
    );
}

export default UserStatusGuard;
