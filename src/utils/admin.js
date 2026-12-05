
// Authorized Back2U Admin UID
export const ADMIN_UID = "OibnDLZAZONlhiVT2Hm7nnGms8v2";

// Check whether the logged-in user is an admin
export function isAdmin(user) {
    return user?.uid === ADMIN_UID;
}
