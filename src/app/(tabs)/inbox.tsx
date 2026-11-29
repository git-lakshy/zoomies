import { ComingSoon } from '@/components/dev/coming-soon';

export default function InboxScreen() {
  return (
    <ComingSoon
      title="Inbox"
      batch="Batch E"
      description="Conversations, unread messages and notifications arrive in Batch E."
      icon="chatbubbles-outline"
      showBack={false}
    />
  );
}
