import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "firebase/firestore";

import { signOut } from "firebase/auth";

import { auth, db } from "../firebase";
import { isAdmin } from "./admin";

const SUSPENDED_MESSAGE =
    "Your Back2U account has been suspended. Please contact an administrator.";

export async function ensureUserProfile(user) {
    if (!user?.uid) {
        throw new Error("Unable to identify the user.");
    }

    const userRef = doc(db, "users", user.uid);

    try {
        const userSnapshot = await getDoc(userRef);

        // Check existing profile
        if (userSnapshot.exists()) {
            const userData = userSnapshot.data();

            if (userData.isDisabled === true) {
                await signOut(auth);
                throw new Error(SUSPENDED_MESSAGE);
            }

            return userData;
        }

        // Create new profile
        const userData = {
            displayName: user.displayName || "",
            email: user.email || "",
            photoURL: user.photoURL || "",
            role: isAdmin(user) ? "admin" : "user",
            isDisabled: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };

        await setDoc(userRef, userData);

        console.log("User profile created successfully!");

        return userData;

    } catch (error) {
        if (error.message !== SUSPENDED_MESSAGE) {
            try {
                await signOut(auth);
            } catch (signOutError) {
                console.error("Sign Out Error:", signOutError);
            }
        }

        console.error("User Profile Error:", error);

        throw error;
    }
}