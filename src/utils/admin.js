// Authorized Back2U Admin UIDs
export const ADMIN_UIDS = [
    "OibnDLZAZONlhiVT2Hm7nnGms8v2",

    // Add more admin UIDs here
];

// Check whether the logged-in user is an admin
export function isAdmin(user) {
    return ADMIN_UIDS.includes(user?.uid);
}