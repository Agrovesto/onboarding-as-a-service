import React from 'react';

import OrganizationSubscriberDetailRouter from './OrganizationSubscriberDetailRouter';

import { InputFinancingProvider } from '@/features/shared/InputFinancing/config/InputFinancingContext';

/**
 * Organization Input Financing subscriber detail page with organization POV provider.
 */
const InputFinancingSubscriberDetailPage: React.FC = () => (
  <InputFinancingProvider pov="organization">
    <OrganizationSubscriberDetailRouter />
  </InputFinancingProvider>
);

export default InputFinancingSubscriberDetailPage;
