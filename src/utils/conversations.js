
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    where,
} from "firebase/firestore";

import { db } from "../firebase";


// Create a new conversation or return an existing one
export async function getOrCreateConversation({ item, user }) {

    if (!user?.uid) {
        throw new Error("Please sign in to contact the item owner.");
    }

    if (!item?.id || !item?.userId) {
        throw new Error("Invalid item information.");
    }

    if (user.uid === item.userId) {
        throw new Error("You cannot start a conversation with yourself.");
    }

    if (item.status !== "active") {
        throw new Error("This item is no longer available.");
    }


    // Find conversations that already include the current user
    const conversationsQuery = query(
        collection(db, "conversations"),
        where("participantIds", "array-contains", user.uid)
    );

    const conversationsSnapshot = await getDocs(
        conversationsQuery
    );


    // Reuse an existing conversation for this item and owner
    const existingConversation = conversationsSnapshot.docs.find(
        (document) => {

            const data = document.data();

            return (
                data.itemId === item.id &&
                data.itemOwnerId === item.userId &&
                data.participantIds?.includes(user.uid)
            );
        }
    );


    if (existingConversation) {
        return existingConversation.id;
    }


    // Use a predictable ID to avoid creating duplicate conversations
    const participants = [
        user.uid,
        item.userId,
    ].sort();

    const conversationId = `${item.id}_${participants.join("_")}`;

    const conversationRef = doc(
        db,
        "conversations",
        conversationId
    );


    // Names used in the conversation list and chat header
    const startedByName =
        user.displayName ||
        user.email?.split("@")[0] ||
        "Back2U User";

    const itemOwnerName =
        item.userName || "Item Owner";


    // Create the conversation
    const conversationData = {
        itemId: item.id,
        itemTitle: item.title || "Untitled Item",

        itemOwnerId: item.userId,
        itemOwnerName,

        participantIds: [
            user.uid,
            item.userId,
        ],

        startedBy: user.uid,
        startedByName,

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };


    try {

        await setDoc(conversationRef, conversationData);

        return conversationId;

    } catch (error) {

        // Another request may have created the same conversation
        // between our initial check and this write.
        try {

            const existingSnapshot = await getDoc(conversationRef);

            if (
                existingSnapshot.exists() &&
                existingSnapshot.data().participantIds?.includes(user.uid)
            ) {
                return conversationId;
            }

        } catch (readError) {
            console.error("Conversation Recovery Error:", readError);
        }

        throw error;
    }
}
