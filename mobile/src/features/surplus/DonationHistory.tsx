import { useRouter } from 'expo-router';
import { Image } from 'react-native';
import { previewMeals } from '@/shared/previewMeals';
import { AppText, Button, Card } from '@/ui';
import { ScreenHeading } from '@/ui/ScreenHeading';
import { useDonations } from './donations';

export function DonationHistory() {
  const router = useRouter();
  const { rows, error } = useDonations();
  return (
    <ScreenHeading title="Donation History">
      <Button variant="outlined" onPress={() => router.dismissTo('/home/donor')}>Back to donor home</Button>
      {!!error && <AppText tone="danger">{error}</AppText>}
      {rows.map(row => (
        <Card key={row.id}>
          {row.photo && <Image source={{ uri: row.photo }} style={{ width: '100%', height: 120 }} />}
          <AppText role="subheading">{row.name}</AppText>
          <AppText>{row.kind} · {row.quantity}</AppText>
          <AppText>{row.location} · {row.until}</AppText>
          <AppText tone="brand">Listed · {row.date}</AppText>
        </Card>
      ))}
      {previewMeals.map(meal => (
        <Card key={meal.id}>
          <AppText role="subheading">{meal.name}</AppText>
          <AppText>{meal.quantity} · {meal.date}</AppText>
          <AppText tone="brand">{meal.status}</AppText>
        </Card>
      ))}
    </ScreenHeading>
  );
}
