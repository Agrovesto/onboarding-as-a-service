import React from 'react';

type ActionIconProps = {
  /** Stroke color for the folder/release glyph. */
  stroke: string;
};

/**
 * Shared folder glyph used on Collect Commitment (white) and Release (gray) actions.
 *
 * @param props - Stroke color for the SVG paths.
 * @returns Decorative 16px action icon.
 */
const FolderReleaseGlyph: React.FC<ActionIconProps> = ({ stroke }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path
      d="M1.33594 3H5.84084C6.37128 3 6.88 3.21071 7.25507 3.58579L9.33594 5.66667"
      stroke={stroke}
      strokeWidth="0.866667"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.33594 9H1.33594"
      stroke={stroke}
      strokeWidth="0.866667"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.66927 5L7.0026 6.33333C7.3708 6.70153 7.3708 7.29847 7.0026 7.66667C6.63442 8.03487 6.03746 8.03487 5.66927 7.66667L4.66927 6.66667C4.09548 7.24047 3.18708 7.305 2.5379 6.81813L2.33594 6.66667"
      stroke={stroke}
      strokeWidth="0.866667"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.33594 7.33464V10.3346C3.33594 11.5917 3.33594 12.2202 3.72646 12.6108C4.11698 13.0013 4.74552 13.0013 6.0026 13.0013H12.0026C13.2597 13.0013 13.8882 13.0013 14.2787 12.6108C14.6693 12.2202 14.6693 11.5917 14.6693 10.3346V8.33464C14.6693 7.07757 14.6693 6.44902 14.2787 6.0585C13.8882 5.66797 13.2597 5.66797 12.0026 5.66797H6.33594"
      stroke={stroke}
      strokeWidth="0.866667"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.1693 9.33464C10.1693 9.97897 9.64694 10.5013 9.0026 10.5013C8.35827 10.5013 7.83594 9.97897 7.83594 9.33464C7.83594 8.6903 8.35827 8.16797 9.0026 8.16797C9.64694 8.16797 10.1693 8.6903 10.1693 9.33464Z"
      stroke={stroke}
      strokeWidth="0.866667"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** White glyph for the primary Collect Commitment button. */
export const CollectCommitmentActionIcon: React.FC = () => <FolderReleaseGlyph stroke="white" />;

/** Gray glyph for the outline Release button. */
export const ReleaseActionIcon: React.FC = () => <FolderReleaseGlyph stroke="#686868" />;
