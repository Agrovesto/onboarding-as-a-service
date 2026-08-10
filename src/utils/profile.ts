export const validateFullName = (val: string) => {
    if (!val.trim()) return 'Full name is required';
    if (val.trim().split(' ').filter(Boolean).length < 2) {
        return 'Please enter at least first and last name';
    }
    return null;
};