import { useRouter } from 'expo-router';
import { AppText, Button, Card } from '@/ui';
import { getPreviewMeal } from '@/shared/previewMeals';
import { useRecipientSession } from '@/shared/recipientSession';
import { CommunityScreen } from './CommunityScreen';

export function NotificationsScreen() {
  const router = useRouter();
  const { ready, error, role, claim } = useRecipientSession();
  const visible = claim && (role !== 'volunteer' || claim.method === 'delivery');
  const completed = claim?.status === 'delivered';
  const activeRoute = role === 'recipient'
    ? '/recipient/accepted'
    : role === 'volunteer' ? '/volunteer-handover' : '/surplus/handover';

  return (
    <CommunityScreen title="Notifications">
      {!ready ? <AppText>{error || 'Loading notifications…'}</AppText> : visible ? (
        <Card tone="warm">
          <AppText role="subheading">
            {completed ? 'Handover confirmed'
              : claim.status === 'picked-up' ? 'Meal on the way'
              : claim.status === 'accepted' ? 'Volunteer accepted the delivery'
              : claim.method === 'pickup' ? 'Meal reserved' : 'Delivery requested'}
          </AppText>
          <AppText>{getPreviewMeal(claim.mealId).name}</AppText>
          {(completed || role !== 'donor' || claim.status !== 'picked-up') && (
            <Button variant="outlined" onPress={() => router.push(completed
              ? { pathname: '/completion', params: { order: claim.id, role } }
              : activeRoute)}>
              {completed ? 'View receipt' : 'View order'}
            </Button>
          )}
        </Card>
      ) : (
        <Card>
          <AppText role="subheading">You’re all caught up</AppText>
          <AppText tone="muted">Order and handover updates will appear here.</AppText>
        </Card>
      )}
    </CommunityScreen>
  );
}
