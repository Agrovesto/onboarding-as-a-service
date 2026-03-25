import { Loader2, Shield } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Modal from '@/components/ui/modal';
import { createOrganizationRole } from '@/services/organization';
import type { CreateOrganizationRolePayload } from '@/services/organization/type';

interface CreateOrganizationRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string;
  onSuccess: () => void;
}

const CreateOrganizationRoleModal = ({
  isOpen,
  onClose,
  businessCode,
  onSuccess,
}: CreateOrganizationRoleModalProps) => {
  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = useCallback(() => {
    setRoleName('');
    setDescription('');
    setIsSubmitting(false);
  }, []);

  useEffect(() => {
    if (!isOpen) resetForm();
  }, [isOpen, resetForm]);

  const handleSubmit = async (): Promise<void> => {
    const name = roleName.trim();
    const desc = description.trim();
    if (!name) {
      toast.error('Role name is required');
      return;
    }
    if (!desc) {
      toast.error('Description is required');
      return;
    }
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }

    const payload: CreateOrganizationRolePayload = {
      roleName: name,
      description: desc,
    };

    setIsSubmitting(true);
    try {
      const response = await createOrganizationRole({ businessCode }, payload);
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to create role');
        return;
      }
      toast.success(response.message || 'Role created successfully.');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(typeof message === 'string' ? message : 'Failed to create role');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="480px">
      <div className="px-8 pb-6 pt-2">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] border-2 border-[#059669]/30 bg-[#ecfdf5]">
            <Shield className="h-7 w-7 text-[#059669]" strokeWidth={1.5} />
          </div>
          <h2 className="text-[18px] font-semibold text-[#1e1e1e]">Create Role</h2>
          <p className="mt-2 max-w-[400px] text-[13px] leading-relaxed text-[#686868]">
            Define a custom role for your organization. Agents can be assigned this role when they are
            added or updated.
          </p>
        </div>

        <div className="mt-6 space-y-4 border-t border-[#efeff3] pt-6">
          <div>
            <label htmlFor="org-role-name" className="mb-1 block text-left text-[13px] text-[#686868]">
              Role name
            </label>
            <input
              id="org-role-name"
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g. Field supervisor"
              disabled={isSubmitting}
              className="w-full rounded-[12px] border border-[#e4e4e6] px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669] disabled:opacity-60"
            />
          </div>
          <div>
            <label
              htmlFor="org-role-description"
              className="mb-1 block text-left text-[13px] text-[#686868]"
            >
              Description
            </label>
            <textarea
              id="org-role-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe responsibilities and permissions for this role"
              rows={4}
              disabled={isSubmitting}
              className="w-full resize-none rounded-[12px] border border-[#e4e4e6] px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669] disabled:opacity-60"
            />
          </div>
        </div>

        <div className="mt-8 flex gap-3 border-t border-[#efeff3] pt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isSubmitting}
            className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create Role
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default CreateOrganizationRoleModal;
