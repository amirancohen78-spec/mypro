import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    Button,
    Stack,
    Typography,
} from '@mui/material';

export type AgeGroup = 'all' | '13+' | '18+';

interface AgeModalProps {
    openForce?: boolean;
    onCloseForce?: () => void;
    onSelectAge: (ageGroup: AgeGroup) => void;
}

export const AgeVerificationModal: React.FC<AgeModalProps> = ({
    openForce = false,
    onCloseForce,
    onSelectAge,
}) => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const savedAge = localStorage.getItem('mypro_age_group');
        if (!savedAge) {
            setIsOpen(true);
        }
    }, []);

    const handleSelect = (group: AgeGroup) => {
        localStorage.setItem('mypro_age_group', group);
        setIsOpen(false);
        if (onCloseForce) onCloseForce();
        onSelectAge(group);
    };

    return (
        <Dialog
            open={isOpen || openForce}
            dir="rtl"
            maxWidth="xs"
            fullWidth
            onClose={() => {
                if (openForce && onCloseForce) onCloseForce();
            }}
        >
            <DialogTitle sx={{ fontWeight: 'bold', textAlign: 'center', pt: 3 }}>
                התאמת תוכן לפי גיל 🎬
            </DialogTitle>

            <DialogContent>
                <DialogContentText sx={{ textAlign: 'center', mb: 3 }}>
                    כדי להציג לך סרטים, סדרות ודיונים שמתאימים לך, אנא בחר את קבוצת הגיל שלך:
                </DialogContentText>

                <Stack spacing={1.5}>
                    <Button
                        variant="outlined"
                        size="large"
                        onClick={() => handleSelect('all')}
                        sx={{ justifyContent: 'space-between', py: 1.5 }}
                    >
                        <span>לכל המשפחה</span>
                        <Typography variant="caption" color="text.secondary">
                            מתחת לגיל 13
                        </Typography>
                    </Button>

                    <Button
                        variant="outlined"
                        size="large"
                        onClick={() => handleSelect('13+')}
                        sx={{ justifyContent: 'space-between', py: 1.5 }}
                    >
                        <span>נוער</span>
                        <Typography variant="caption" color="text.secondary">
                            גילאי 13–17
                        </Typography>
                    </Button>

                    <Button
                        variant="contained"
                        size="large"
                        onClick={() => handleSelect('18+')}
                        sx={{ justifyContent: 'space-between', py: 1.5 }}
                    >
                        <span>מבוגרים (גישה מלאה)</span>
                        <Typography variant="caption" sx={{ opacity: 0.9 }}>
                            18+
                        </Typography>
                    </Button>
                </Stack>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', textAlign: 'center', mt: 2.5 }}
                >
                    הבחירה נשמרת במכשירך וניתנת לשינוי בכל עת.
                </Typography>
            </DialogContent>
        </Dialog>
    );
};
