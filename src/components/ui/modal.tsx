import { X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** CSS length for max width, e.g. `539px` or `32rem`. Panel is full width up to this value. */
  width?: string;
};

const DEFAULT_MAX_WIDTH = '28rem';

const Modal = ({ isOpen, onClose, children, width }: ModalProps) => {
  if (!isOpen) return null;

  const panelStyle: CSSProperties = {
    width: '100%',
    maxWidth: width ?? DEFAULT_MAX_WIDTH,
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 px-4">
      <div
        className="relative rounded-[16px] bg-white shadow-lg"
        style={panelStyle}
      >
        <button
          type="button"
          className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
