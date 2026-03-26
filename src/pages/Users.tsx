import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { collection, onSnapshot, orderBy, query, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import PageMeta from "../components/common/PageMeta";
import {
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableRow,
} from "../components/ui/table";
import { toast, showSwal } from "../utils/sweetalert";
import { EyeIcon, PencilIcon, TrashBinIcon } from "../icons";
import { Modal } from "../components/ui/modal";

interface UserData {
    id: string;
    username?: string;
    email?: string;
    createdAt?: any;
    likedSongIds?: string[];
}

export default function Users() {
    const [users, setUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [songMetadata, setSongMetadata] = useState<Record<string, { name: string; image: string }>>({});

    // Real-time Firestore Updates (WebSocket-like behavior)
    useEffect(() => {
        const usersRef = collection(db, "users");
        const q = query(usersRef, orderBy("createdAt", "desc"));

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const userData = querySnapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            })) as UserData[];

            setUsers(userData);
            setLoading(false);
        }, (error) => {
            console.error("Error with real-time users:", error);
            // Fallback for missing index
            onSnapshot(collection(db, "users"), (snapshot) => {
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as UserData[];
                setUsers(data);
                setLoading(false);
            });
        });

        return () => unsubscribe();
    }, []);

    // Fetch song metadata from JioSaavn API
    useEffect(() => {
        const fetchMissingSongs = async () => {
            const allIds = Array.from(new Set(users.flatMap(u => u.likedSongIds || []))).filter(id => id && !songMetadata[id]);

            if (allIds.length === 0) return;

            const batches = [];
            for (let i = 0; i < allIds.length; i += 50) {
                batches.push(allIds.slice(i, i + 50));
            }

            for (const batch of batches) {
                try {
                    const response = await fetch(`https://saavn.sumit.co/api/songs?ids=${batch.join(',')}`);
                    const result = await response.json();

                    const songsArray = Array.isArray(result) ? result : (result.data || []);

                    if (Array.isArray(songsArray)) {
                        const newMetadata = { ...songMetadata };
                        songsArray.forEach((song: any) => {
                            if (!song || !song.id) return;

                            const rawName = song.name || song.title || "Unknown Title";
                            const decodedName = typeof rawName === 'string'
                                ? rawName.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
                                : "Unknown Title";

                            // Get the highest quality image if available, else first one, else placeholder
                            const imageUrl = Array.isArray(song.image)
                                ? (song.image[song.image.length - 1]?.url || song.image[0]?.url)
                                : (song.image || "");

                            newMetadata[song.id] = {
                                name: decodedName,
                                image: imageUrl
                            };
                        });
                        setSongMetadata(prev => ({ ...prev, ...newMetadata }));
                    }
                } catch (error) {
                    console.error("Error fetching batch of song names:", error);
                }
            }
        };

        if (users.length > 0) {
            fetchMissingSongs();
        }
    }, [users]);

    const formatDate = (date: any) => {
        if (!date) return "N/A";
        if (date && typeof date === 'object' && 'seconds' in date) {
            return new Date(date.seconds * 1000).toLocaleDateString();
        }
        if (date.toDate) return date.toDate().toLocaleDateString();
        if (typeof date === "string") return new Date(date).toLocaleDateString();
        return "N/A";
    };

    const renderLikedSongsCount = (songIds?: string[]) => {
        const count = songIds?.length || 0;
        return (
            <div className="flex items-center gap-1.5">
                <span className={`flex h-2 w-2 rounded-full ${count > 0 ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'}`}></span>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {count} {count === 1 ? 'song' : 'songs'}
                </span>
            </div>
        );
    };

    const handleViewUser = (user: UserData) => {
        setSelectedUser(user);
        setIsModalOpen(true);
    };

    const handleDeleteUser = async (userId: string) => {
        const result = await showSwal({
            title: "Are you sure?",
            text: "This user will be permanently removed.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, delete now",
            cancelButtonText: "Cancel",
            reverseButtons: true
        });

        if (result.isConfirmed) {
            try {
                await deleteDoc(doc(db, "users", userId));
                toast.fire({
                    icon: "success",
                    title: "User removed instantly",
                });
            } catch (error) {
                console.error("Error deleting user:", error);
                toast.fire({
                    icon: "error",
                    title: "Action failed",
                });
            }
        }
    };

    const handleEditUser = async (user: UserData) => {
        const { value: username } = await showSwal({
            title: 'Update Username',
            input: 'text',
            inputLabel: 'Username',
            inputValue: user.username,
            showCancelButton: true,
            confirmButtonText: 'Save Changes',
            cancelButtonText: 'Discard',
            inputValidator: (value: string) => {
                if (!value) return 'Username is required';
                return null;
            }
        });

        if (username) {
            // Show waiting message in corner (no timer)
            toast.fire({
                title: "Updating username...",
                icon: "info",
                timer: undefined,
                timerProgressBar: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            try {
                // Perform the update in Firestore only
                await updateDoc(doc(db, "users", user.id), {
                    username: username
                });

                // Success message
                toast.fire({
                    icon: "success",
                    title: "Profile updated live",
                    timer: 3000,
                    timerProgressBar: true
                });
            } catch (error) {
                console.error("Error updating user:", error);
                toast.fire({
                    icon: "error",
                    title: "Update failed",
                });
            }
        }
    };

    return (
        <>
            <PageMeta title="Users | WaveBox Admin" description="User Management" />
            <PageBreadcrumb pageTitle="Users" />

            <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
                <div className="max-w-full overflow-x-auto">
                    <Table>
                        <TableHeader className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                            <TableRow>
                                <TableCell isHeader className="px-5 py-4 text-left text-sm font-semibold text-gray-800 dark:text-white/90">Sl No</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-left text-sm font-semibold text-gray-800 dark:text-white/90">User</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-left text-sm font-semibold text-gray-800 dark:text-white/90">Email</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-left text-sm font-semibold text-gray-800 dark:text-white/90">Liked Songs</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-left text-sm font-semibold text-gray-800 dark:text-white/90">Joined Date</TableCell>
                                <TableCell isHeader className="px-5 py-4 text-right text-sm font-semibold text-gray-800 dark:text-white/90">Actions</TableCell>
                            </TableRow>
                        </TableHeader>

                        <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="px-5 py-10 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-brand-500 mb-2"></div>
                                            <p className="text-gray-500 dark:text-gray-400">Loading live data...</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="px-5 py-20 text-center text-gray-500 dark:text-gray-400">No users found.</TableCell>
                                </TableRow>
                            ) : (
                                users.map((user, index) => (
                                    <TableRow key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02] transition-colors">
                                        <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">{index + 1}</TableCell>
                                        <TableCell className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-brand-500/10 flex items-center justify-center text-brand-500 font-bold uppercase text-xs">
                                                    {user.username ? user.username.charAt(0) : "U"}
                                                </div>
                                                <span className="text-sm font-medium text-gray-800 dark:text-white/90">{user.username || "Anonymous"}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">{user.email || "N/A"}</TableCell>
                                        <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">{renderLikedSongsCount(user.likedSongIds)}</TableCell>
                                        <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">{formatDate(user.createdAt)}</TableCell>
                                        <TableCell className="px-5 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button onClick={() => handleViewUser(user)} className="p-2 text-gray-500 hover:text-brand-500 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-all" title="View"><EyeIcon className="size-5 fill-current" /></button>
                                                <button onClick={() => handleEditUser(user)} className="p-2 text-gray-500 hover:text-brand-500 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-all" title="Edit"><PencilIcon className="size-5 fill-current" /></button>
                                                <button onClick={() => handleDeleteUser(user.id)} className="p-2 text-gray-500 hover:text-error-500 dark:hover:text-error-400 rounded-lg hover:bg-error-50 dark:hover:bg-error-500/10 transition-all" title="Delete"><TrashBinIcon className="size-5 fill-current" /></button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Redesigned Minimal Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} className="max-w-[550px] p-6 lg:p-8">
                <div className="flex flex-col space-y-8">
                    {/* Header: Identity */}
                    <div className="flex items-center gap-5 pb-6 border-b border-gray-100 dark:border-gray-800">
                        <div className="h-14 w-14 rounded-2xl bg-gray-50 dark:bg-white/5 flex items-center justify-center text-brand-500 font-bold text-2xl border border-gray-100 dark:border-white/10 uppercase shadow-sm">
                            {selectedUser?.username ? selectedUser.username.charAt(0) : "U"}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white/90 leading-tight">
                                {selectedUser?.username || "Anonymous User"}
                            </h3>
                            <p className="text-sm font-medium text-gray-400 dark:text-gray-500 mt-0.5">
                                {selectedUser?.email || "No email provided"}
                            </p>
                        </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-[1.4fr_1fr] gap-x-12 gap-y-6">
                        <div className="space-y-1">
                            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Account ID</h4>
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 font-mono">{selectedUser?.id}</p>
                        </div>
                        <div className="space-y-1">
                            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Member Since</h4>
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{formatDate(selectedUser?.createdAt)}</p>
                        </div>
                    </div>

                    {/* Liked Songs Minimal List */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-gray-800 dark:text-white/90 uppercase tracking-widest flex items-center gap-2">
                                Liked Library
                                <span className="px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500 text-[10px] font-bold">
                                    {selectedUser?.likedSongIds?.length || 0}
                                </span>
                            </h4>
                        </div>

                        <div className="bg-gray-50/50 dark:bg-white/[0.02] rounded-2xl border border-gray-100 dark:border-gray-800 max-h-[300px] overflow-y-auto no-scrollbar">
                            {selectedUser?.likedSongIds && selectedUser.likedSongIds.length > 0 ? (
                                <div className="divide-y divide-gray-100/50 dark:divide-white/5">
                                    {selectedUser.likedSongIds.map((songId, idx) => (
                                        <div key={idx} className="flex items-center gap-4 p-4 hover:bg-white dark:hover:bg-white/5 transition-all group">
                                            <span className="text-[10px] font-bold text-gray-300 dark:text-gray-600 group-hover:text-brand-500 w-5">{(idx + 1).toString().padStart(2, '0')}</span>

                                            {/* Song Poster with Lazy Loading */}
                                            <div className="h-10 w-10 rounded-lg overflow-hidden bg-gray-100 dark:bg-white/5 border border-gray-100 dark:border-white/5 flex-shrink-0">
                                                {songMetadata[songId]?.image ? (
                                                    <img
                                                        src={songMetadata[songId].image}
                                                        alt=""
                                                        className="h-full w-full object-cover transition-transform group-hover:scale-110"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center">
                                                        <div className="w-4 h-4 rounded-full border-2 border-brand-500/20 border-t-brand-500 animate-spin"></div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 truncate group-hover:text-brand-500 transition-colors">
                                                    {songMetadata[songId]?.name || <span className="opacity-40 font-normal italic">Fetching title...</span>}
                                                </p>
                                                <p className="text-[9px] font-medium text-gray-400 opacity-60 mt-0.5 tracking-wider uppercase">ID: {songId}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-16 text-center">
                                    <p className="text-sm text-gray-400 font-medium italic">Empty library</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-4 flex justify-end">
                        <button
                            onClick={() => setIsModalOpen(false)}
                            className="px-6 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-sm font-bold hover:opacity-90 transition-all transform active:scale-95 shadow-lg shadow-gray-900/10 dark:shadow-none"
                        >
                            Got it
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
