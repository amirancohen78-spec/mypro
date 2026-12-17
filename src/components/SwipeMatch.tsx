import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { doc, setDoc, updateDoc, deleteField, onSnapshot, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';
import '../SwipeMatch.css';
import { User } from 'firebase/auth';

export interface SwipeItem {
    id: string | number;
    title: string;
    image: string;
}

interface SwipeMatchProps {
    items?: SwipeItem[];
    user?: User | null;
}

const FALLBACK_IMAGE =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="342" height="513" viewBox="0 0 342 513">' +
        '<rect width="342" height="513" fill="#1e293b"/>' +
        '<text x="50%" y="50%" font-size="72" text-anchor="middle" dy=".3em">🎬</text>' +
        '</svg>'
    );

const DEFAULT_ITEMS: SwipeItem[] = [
    { id: 1, title: 'סדרה לדוגמה 1', image: FALLBACK_IMAGE },
    { id: 2, title: 'סדרה לדוגמה 2', image: FALLBACK_IMAGE },
    { id: 3, title: 'סדרה לדוגמה 3', image: FALLBACK_IMAGE },
];

const getGuestUserId = () => {
    let id = sessionStorage.getItem('swipe_user_id');
    if (!id) {
        id = 'user_' + Math.random().toString(36).substring(2, 9);
        sessionStorage.setItem('swipe_user_id', id);
    }
    return id;
};

export default function SwipeMatch({ items = DEFAULT_ITEMS, user = null }: SwipeMatchProps) {
    const [roomId, setRoomId] = useState<string>('');
    const [inputCode, setInputCode] = useState<string>('');
    const [copied, setCopied] = useState<boolean>(false);

    const [roomItems, setRoomItems] = useState<SwipeItem[]>(items);
    const [currentIndex, setCurrentIndex] = useState<number>(0);
    const [matchQueue, setMatchQueue] = useState<SwipeItem[]>([]);
    const [allMatches, setAllMatches] = useState<SwipeItem[]>([]);
    const [members, setMembers] = useState<Record<string, string>>({});

    const [contactInfo, setContactInfo] = useState<string>('');
    const [roomContacts, setRoomContacts] = useState<Record<string, string>>({});

    const guestId = useRef(getGuestUserId()).current;
    const activeUserId = user ? user.uid : guestId;
    const activeUserName = user?.displayName || 'אורח';

    const shownMatches = useRef<Set<string | number>>(new Set());

    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-20, 20]);
    const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);

    const currentMatchedItem = matchQueue[0] || null;

    const handleCreateRoom = async () => {
        const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
        const roomRef = doc(db, 'rooms', randomCode);

        await setDoc(roomRef, {
            items: items,
            members: {
                [activeUserId]: activeUserName,
            },
            contacts: contactInfo.trim() ? { [activeUserId]: contactInfo.trim() } : {},
            likes: {},
            createdAt: Date.now(),
        });

        setRoomItems(items);
        setRoomId(randomCode);
    };

    const handleJoinRoom = (e: React.FormEvent) => {
        e.preventDefault();
        if (inputCode.trim().length >= 3) {
            setRoomId(inputCode.trim().toUpperCase());
        }
    };

    const copyRoomCode = () => {
        navigator.clipboard.writeText(roomId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleLeaveRoom = async () => {
        if (roomId) {
            try {
                const roomRef = doc(db, 'rooms', roomId);
                await updateDoc(roomRef, {
                    [`members.${activeUserId}`]: deleteField(),
                    [`contacts.${activeUserId}`]: deleteField(),
                });
            } catch (err) {
                console.error('Error leaving room:', err);
            }
        }

        setRoomId('');
        setInputCode('');
        setRoomItems(items);
        setCurrentIndex(0);
        setMatchQueue([]);
        setAllMatches([]);
        setMembers({});
        setRoomContacts({});
        shownMatches.current.clear();
    };

    const handleCloseMatchModal = () => {
        setMatchQueue((prev) => prev.slice(1));
    };

    useEffect(() => {
        if (!roomId) return;

        const roomRef = doc(db, 'rooms', roomId);

        setDoc(
            roomRef,
            {
                members: {
                    [activeUserId]: activeUserName,
                },
                ...(contactInfo.trim() ? { contacts: { [activeUserId]: contactInfo.trim() } } : {}),
            },
            { merge: true }
        );

        const unsubscribe = onSnapshot(roomRef, (snapshot) => {
            if (!snapshot.exists()) return;

            const data = snapshot.data();

            if (data.members) {
                setMembers(data.members);
            }

            if (data.contacts) {
                setRoomContacts(data.contacts);
            }

            const activeItems: SwipeItem[] = data.items && data.items.length > 0 ? data.items : items;
            setRoomItems(activeItems);

            const likesMap = data.likes || {};
            const currentMatches: SwipeItem[] = [];

            for (const item of activeItems) {
                const usersWhoLiked: string[] = likesMap[String(item.id)] || [];

                if (usersWhoLiked.includes(activeUserId) && usersWhoLiked.length >= 2) {
                    currentMatches.push(item);

                    if (!shownMatches.current.has(item.id)) {
                        shownMatches.current.add(item.id);
                        setMatchQueue((prev) => [...prev, item]);
                    }
                }
            }

            setAllMatches(currentMatches);
        });

        return () => unsubscribe();
    }, [roomId, activeUserId, activeUserName, items, contactInfo]);

    const handleSwipe = async (direction: 'left' | 'right') => {
        const currentItem = roomItems[currentIndex];
        if (!currentItem || !roomId) return;

        x.set(0);
        setCurrentIndex((prev) => prev + 1);

        if (direction === 'right') {
            const roomRef = doc(db, 'rooms', roomId);
            await setDoc(
                roomRef,
                {
                    likes: {
                        [String(currentItem.id)]: arrayUnion(activeUserId),
                    },
                },
                { merge: true }
            );
        }
    };

    const handleDragEnd = (_: any, info: { offset: { x: number } }) => {
        if (info.offset.x > 100) {
            handleSwipe('right');
        } else if (info.offset.x < -100) {
            handleSwipe('left');
        }
    };

    if (!roomId) {
        return (
            <div className="swipe-container">
                <div className="lobby-card">
                    <h2>בוחרים במה לצפות 🍿</h2>
                    {user && (
                        <p style={{ color: '#10b981', fontWeight: 'bold', marginBottom: '8px' }}>
                            מחובר בתור {user.displayName}
                        </p>
                    )}
                    <p style={{ color: '#64748b', marginBottom: '16px' }}>
                        צרו חדר משותף, שלחו את הקוד לחבר ותגלו על איזו סדרה שניכם מסכימים
                    </p>

                    <input
                        type="text"
                        className="room-input"
                        placeholder="טלפון לוואטסאפ או @אינסטגרם (ליצירת קשר ב-5 התאמות)"
                        value={contactInfo}
                        onChange={(e) => setContactInfo(e.target.value)}
                        style={{ marginBottom: '12px', width: '100%', boxSizing: 'border-box' }}
                    />

                    <button className="btn-create-room" onClick={handleCreateRoom}>
                        + צור חדר חדש
                    </button>
                    <div className="divider">או הצטרפו לחדר קיים</div>
                    <form className="join-form" onSubmit={handleJoinRoom}>
                        <input
                            type="text"
                            className="room-input"
                            placeholder="הזן קוד חדר"
                            value={inputCode}
                            onChange={(e) => setInputCode(e.target.value)}
                            maxLength={6}
                        />
                        <button type="submit" className="btn-join">כניסה</button>
                    </form>
                </div>
            </div>
        );
    }

    const currentItem = roomItems[currentIndex];
    const memberNames = Object.values(members);

    return (
        <div className="swipe-container">
            <div className="room-badge">
                קוד חדר: <strong>{roomId}</strong>
                <button className="btn-copy" onClick={copyRoomCode}>
                    {copied ? 'הועתק!' : 'העתק קוד'}
                </button>
                <button
                    className="btn-copy"
                    onClick={handleLeaveRoom}
                    style={{ marginRight: '8px', color: '#ef4444' }}
                >
                    יציאה
                </button>
            </div>

            <div style={{ marginBottom: '12px', fontSize: '0.9rem', color: '#64748b' }}>
                משתתפים בחדר ({memberNames.length}): <strong>{memberNames.join(', ')}</strong>
            </div>

            {currentItem ? (
                <>
                    <motion.div
                        key={currentItem.id}
                        className="swipe-card"
                        style={{ x, rotate, opacity }}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        onDragEnd={handleDragEnd}
                    >
                        <img
                            src={currentItem.image}
                            alt={currentItem.title}
                            className="card-image"
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_IMAGE;
                            }}
                        />

                        <div className="card-info">
                            <h3>{currentItem.title}</h3>
                        </div>
                    </motion.div>

                    <div className="controls">
                        <button className="btn-action" onClick={() => handleSwipe('left')} aria-label="דלג">
                            ❌
                        </button>
                        <button className="btn-action" onClick={() => handleSwipe('right')} aria-label="לייק">
                            ❤️
                        </button>
                    </div>
                </>
            ) : (
                <div className="card-info">
                    <h2>עברת על כל הסדרות! 🎉</h2>
                    <p>ממתינים לבחירות של השותף שלך בחדר...</p>
                </div>
            )}

            {allMatches.length > 0 && (
                <div style={{ marginTop: '24px', textAlign: 'center', maxWidth: '400px' }}>
                    <h4>התאמות בחדר ({allMatches.length}) ✨</h4>
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {allMatches.map((m) => (
                            <div key={m.id} style={{ width: '80px', fontSize: '0.8rem' }}>
                                <img
                                    src={m.image}
                                    alt={m.title}
                                    style={{ width: '100%', borderRadius: '8px' }}
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = FALLBACK_IMAGE;
                                    }}
                                />
                                <div style={{ marginTop: '4px', fontWeight: 'bold' }}>{m.title}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {allMatches.length >= 5 && (
                <div
                    style={{
                        marginTop: '20px',
                        padding: '16px',
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                        border: '1px solid #10b981',
                        textAlign: 'center',
                        maxWidth: '400px',
                    }}
                >
                    <h3 style={{ margin: '0 0 8px 0', color: '#10b981' }}>
                        🔥 וואו! כבר {allMatches.length} התאמות משותפות!
                    </h3>
                    <p style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: '12px' }}>
                        יש לכם טעם ממש דומה — זה הזמן לתאם צפייה משותפת:
                    </p>

                    {Object.entries(roomContacts)
                        .filter(([uid]) => uid !== activeUserId)
                        .map(([uid, contact]) => {
                            const partnerName = members[uid] || 'השותף/ה לחדר';
                            const cleanPhone = contact.replace(/[^0-9]/g, '');
                            const isPhone = cleanPhone.length >= 9;
                            const waPhone = cleanPhone.startsWith('0') ? '972' + cleanPhone.slice(1) : cleanPhone;
                            const message = encodeURIComponent(
                                `היי ${partnerName}! יצאו לנו ${allMatches.length} התאמות משותפות ב-Swipe Match 🍿 מתי רואים?`
                            );

                            return (
                                <div key={uid} style={{ marginTop: '8px' }}>
                                    {isPhone ? (
                                        <a
                                            href={`https://wa.me/${waPhone}?text=${message}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn-create-room"
                                            style={{
                                                display: 'inline-block',
                                                textDecoration: 'none',
                                                backgroundColor: '#25D366',
                                                color: '#fff',
                                            }}
                                        >
                                            💬 שלח וואטסאפ ל-{partnerName}
                                        </a>
                                    ) : (
                                        <div style={{ color: '#38bdf8', fontWeight: 'bold' }}>
                                            פרטי קשר של {partnerName}: {contact}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                </div>
            )}

            {currentMatchedItem && (
                <div className="modal-overlay" onClick={handleCloseMatchModal}>
                    <motion.div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ scale: 0.7, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                    >
                        <div style={{ fontSize: '2.5rem', marginBottom: '4px' }}>🍿✨</div>
                        <h1 style={{ margin: '0 0 8px 0' }}>יש התאמה!</h1>
                        <p style={{ margin: '0 0 16px 0', color: '#cbd5e1' }}>
                            שניכם בחרתם לצפות ב<strong>{currentMatchedItem.title}</strong>
                        </p>

                        <img
                            src={currentMatchedItem.image}
                            alt={currentMatchedItem.title}
                            className="modal-match-img"
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_IMAGE;
                            }}
                        />

                        {allMatches.length >= 5 && (
                            <div
                                style={{
                                    marginTop: '16px',
                                    padding: '12px',
                                    borderRadius: '10px',
                                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                                    border: '1px solid #10b981',
                                }}
                            >
                                <div style={{ color: '#10b981', fontWeight: 'bold', marginBottom: '6px' }}>
                                    🔥 יש לכם כבר {allMatches.length} התאמות! אתם ממש מתאימים
                                </div>

                                {Object.entries(roomContacts).filter(([uid]) => uid !== activeUserId).length > 0 ? (
                                    Object.entries(roomContacts)
                                        .filter(([uid]) => uid !== activeUserId)
                                        .map(([uid, contact]) => {
                                            const partnerName = members[uid] || 'השותף/ה';
                                            const cleanPhone = contact.replace(/[^0-9]/g, '');
                                            const isPhone = cleanPhone.length >= 9;
                                            const waPhone = cleanPhone.startsWith('0')
                                                ? '972' + cleanPhone.slice(1)
                                                : cleanPhone;
                                            const msg = encodeURIComponent(
                                                `היי ${partnerName}! יצאו לנו ${allMatches.length} התאמות משותפות ב-Swipe Match 🍿 מתי רואים?`
                                            );

                                            return isPhone ? (
                                                <a
                                                    key={uid}
                                                    href={`https://wa.me/${waPhone}?text=${msg}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn-create-room"
                                                    style={{
                                                        display: 'inline-block',
                                                        textDecoration: 'none',
                                                        backgroundColor: '#25D366',
                                                        color: '#fff',
                                                        marginTop: '6px',
                                                    }}
                                                >
                                                    💬 שלח וואטסאפ ל-{partnerName}
                                                </a>
                                            ) : (
                                                <div key={uid} style={{ color: '#38bdf8', fontWeight: 'bold', marginTop: '4px' }}>
                                                    צור קשר עם {partnerName}: {contact}
                                                </div>
                                            );
                                        })
                                ) : (
                                    <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                                        השותף/ה לא הזינו פרטי קשר בכניסה לחדר
                                    </div>
                                )}
                            </div>
                        )}

                        {matchQueue.length > 1 && (
                            <div style={{ fontSize: '0.85rem', color: '#38bdf8', marginTop: '8px' }}>
                                יש עוד {matchQueue.length - 1} התאמות נוספות ממתינות!
                            </div>
                        )}

                        <button
                            className="btn-continue"
                            onClick={handleCloseMatchModal}
                            style={{ marginTop: '16px', width: '100%' }}
                        >
                            {matchQueue.length > 1 ? 'להתאמה הבאה ➔' : 'המשך להחליק'}
                        </button>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
