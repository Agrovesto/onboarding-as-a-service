import {
    Provider_Icon_Cafeone,
    Provider_Icon_Etranzact,
    Provider_Icon_Momo,
    Provider_Icon_Opay,
    Provider_Icon_Paga,
    Provider_Icon_Palmpay,
} from '@/assets/images';
import type { WalletListItem } from '@/services/shared/type';

/**
 * Returns the matching image asset path based on the provider type.
 */
export function getWalletProviderIconSrc(walletType?: string | null): string | null {
    const type = walletType?.toUpperCase() ?? '';
    switch (type) {
        case 'MOMO':
        case 'MTN MOMO':
        case 'MTN_MOMO':
            return Provider_Icon_Momo;
        case 'PAGA':
            return Provider_Icon_Paga;
        case 'OPAY':
            return Provider_Icon_Opay;
        case 'CAFEONE':
            return Provider_Icon_Cafeone;
        case 'PALMPAY':
            return Provider_Icon_Palmpay;
        case 'ETRANZACT':
        case 'ETRANSACT':
            return Provider_Icon_Etranzact;
        default:
            return null;
    }
}

/**
 * Formats a raw wallet type string into a human-readable display name.
 */
export function walletTypeDisplayName(walletType?: string | null): string {
    if (!walletType) return 'Wallet';

    const map: Record<string, string> = {
        MTN_MOMO: 'MTN MoMo',
        MOMO: 'MTN MoMo',
        PAGA: 'Paga',
        OPAY: 'Opay',
        CAFEONE: 'CafeOne',
        PALMPAY: 'Palmpay',
        ETRANZACT: 'Etranzact',
        FLUTTERWAVE: 'Flutterwave Wallet',
    };

    const key = walletType.toUpperCase();
    return map[key] ?? walletType;
}

/**
 * Returns the resolved display name for a wallet item.
 */
export function walletDisplayName(w: WalletListItem): string {
    const name = w.providerName.trim();
    
    if (name) {
        switch (name.toLowerCase()) {
            case 'mtn momo':
            case 'momo':
                return 'MTN MoMo';
            case 'etransact':
                return 'eTranzact';
        }
        if (name.toLowerCase() === 'momo') return 'MTN MoMo';
        return name;
    }
    
    if (w.walletType?.trim()) {
        return walletTypeDisplayName(w.walletType);
    }
    
    return 'Wallet';
}


// format wallet balance
export function formatWalletBalance(w: WalletListItem): string {
    const n = Number(w.walletBalance) || 0;
    if (w.currency === 'NGN') return `₦${n.toLocaleString('en-NG')}`;
    return `${w.currency} ${n.toLocaleString('en-NG')}`;
}