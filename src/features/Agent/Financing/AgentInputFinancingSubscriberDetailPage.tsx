import { InputFinancingProvider } from '@/features/Organization/Financing/config/InputFinancingContext';
import InputFinancingSubscriberDetailPage from '@/features/Organization/Financing/SubscriberDetail/InputFinancingSubscriberDetailPage';

/**
 * Agent POV wrapper for the shared input financing subscriber detail page.
 */
const AgentInputFinancingSubscriberDetailPage: React.FC = () => (
  <InputFinancingProvider pov="agent">
    <InputFinancingSubscriberDetailPage />
  </InputFinancingProvider>
);

export default AgentInputFinancingSubscriberDetailPage;
