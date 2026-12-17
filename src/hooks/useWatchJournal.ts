import { useState, useEffect } from 'react';
export interface JournalEntry {
    watched: boolean;
    rating: number; // 0 עד 5 כוכבים
    note: string;
    title?: string;
}

const JOURNAL_KEY = 'mypro_watch_journal';

export function useWatchJournal() {
    const [journal, setJournal] = useState<Record<number, JournalEntry>>(() => {
        try {
            const saved = localStorage.getItem(JOURNAL_KEY);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    useEffect(() => {
        const handleSync = () => {
            try {
                const saved = localStorage.getItem(JOURNAL_KEY);
                setJournal(saved ? JSON.parse(saved) : {});
            } catch {
                setJournal({});
            }
        };

        window.addEventListener('journal-updated', handleSync);
        return () => window.removeEventListener('journal-updated', handleSync);
    }, []);

    const updateEntry = (id: number, partial: Partial<JournalEntry>) => {
        const current = journal[id] || { watched: false, rating: 0, note: '' };
        const updated = {
            ...journal,
            [id]: { ...current, ...partial },
        };
        localStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
        setJournal(updated);
        window.dispatchEvent(new Event('journal-updated'));
    };

    const getEntry = (id: number): JournalEntry => {
        return journal[id] || { watched: false, rating: 0, note: '' };
    };

    return { journal, updateEntry, getEntry };
}
