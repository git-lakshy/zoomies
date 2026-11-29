import { ComingSoon } from '@/components/dev/coming-soon';

export default function MyRidesScreen() {
  return (
    <ComingSoon
      title="My rides"
      batch="Batch D"
      description="Hosting, joined rides and your requests — with approve and reject actions — arrive in Batch D."
      icon="car-outline"
      showBack={false}
    />
  );
}
