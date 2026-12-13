import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused, useRouter } from 'expo-router';
import { useState, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { AppText, Button, Field } from '@/ui';
import { ScreenHeading } from '@/ui/ScreenHeading';
import { HandoverQr } from '@/ui/HandoverQr';
import {
  acceptDelivery,
  handoverCode,
  useRecipientSession,
  verifyHandover,
  type Claim,
  type Stage,
} from '@/shared/recipientSession';

import { formatMealQuantity, getPreviewMeal } from '@/shared/previewMeals';

function OrderMeal({ claim }: { claim: Claim }) {
  const meal = getPreviewMeal(claim.mealId);
  return <AppText role="subheading">{meal.name} · {formatMealQuantity(meal, claim.quantity)}</AppText>;
}

const inspections = [
  'Packaging is intact',
  'Food looks safe to collect',
  'Food is within its usable time window',
];

export function OrderHandoverScreen() {
  const { claim, ready, error } = useRecipientSession();
  const router = useRouter();
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState('');
  return (
    <ScreenHeading title="Verify order handover">
      {ready && claim?.method === 'delivery' && claim.status !== 'delivered' ? (
        claim.status === 'claimed' ? (
          <>
            <OrderMeal claim={claim} />
            <AppText>Order {claim.id} is waiting for a volunteer.</AppText>
            <Button disabled={accepting} onPress={async () => {
              setAccepting(true);
              setAcceptError('');
              try {
                await acceptDelivery(claim.id);
              } catch (cause) {
                setAcceptError(cause instanceof Error ? cause.message : 'Could not accept this delivery.');
              } finally {
                setAccepting(false);
              }
            }}>Accept delivery</Button>
            {acceptError ? <AppText tone="danger">{acceptError}</AppText> : null}
          </>
        ) : <Scanner
          key={claim.id + claim.status}
          claim={claim}
          stage={claim.status === 'accepted' ? 'pickup' : 'delivery'}
          volunteer
        />
      ) : claim?.status === 'delivered' && claim.method === 'delivery' ? (
        <Button
          onPress={() =>
            router.push({
              pathname: '/completion',
              params: { role: 'volunteer', order: claim.id },
            })
          }
        >
          View completed order
        </Button>
      ) : (
        <AppText>
          {error ||
            (ready ? 'No active delivery to verify.' : 'Loading orders…')}
        </AppText>
      )}
      <Button variant="outlined" onPress={() => router.push('/food-map')}>
        Open food map
      </Button>
    </ScreenHeading>
  );
}

export function DonorHandoverScreen() {
  const { claim, ready, error } = useRecipientSession();
  const router = useRouter();
  return (
    <ScreenHeading title="Order handover">
      {claim?.status === 'claimed' || claim?.status === 'accepted' ? (
        claim.method === 'pickup' ? (
          <Scanner key={claim.id} claim={claim} stage="pickup" />
        ) : (
          <>
            <OrderMeal claim={claim} />
            <AppText>
              Show this pickup code to the volunteer for order {claim.id}.
            </AppText>
            <HandoverQr code={handoverCode(claim, 'pickup')} />
            <AppText selectable>{handoverCode(claim, 'pickup')}</AppText>
          </>
        )
      ) : claim?.status === 'delivered' ? (
        <Button
          onPress={() =>
            router.push({
              pathname: '/completion',
              params: { role: 'donor', order: claim.id },
            })
          }
        >
          View completed order
        </Button>
      ) : (
        <AppText>
          {error ||
            (ready ? 'No order is waiting for pickup.' : 'Loading orders…')}
        </AppText>
      )}
    </ScreenHeading>
  );
}

function Scanner({
  claim,
  stage,
  volunteer = false,
}: {
  claim: Claim;
  stage: Stage;
  volunteer?: boolean;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const focused = useIsFocused();
  const [checks, setChecks] = useState<string[]>([]);
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const scanning = useRef(false);
  const complete =
    !volunteer || stage === 'delivery' || checks.length === inspections.length;
  async function verify(value: string) {
    if (scanning.current) return;
    scanning.current = true;
    setCamera(false);
    try {
      await verifyHandover(claim.id, stage, value, complete);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not verify the code.',
      );
    } finally {
      scanning.current = false;
    }
  }
  return (
    <>
      <OrderMeal claim={claim} />
      <AppText>
        Order {claim.id} ·{' '}
        {stage === 'pickup' ? 'Confirm pickup' : 'Confirm delivery'}
      </AppText>
      {volunteer && stage === 'pickup' && (
        <>
          <AppText role="subheading">Pickup checklist</AppText>
          {inspections.map((item) => (
            <Button
              key={item}
              variant={checks.includes(item) ? 'mintToggle' : 'outlined'}
              onPress={() =>
                setChecks((previous) =>
                  previous.includes(item)
                    ? previous.filter((value) => value !== item)
                    : [...previous, item],
                )
              }
            >
              {checks.includes(item) ? '✓ ' + item : item}
            </Button>
          ))}
        </>
      )}
      <Button
        disabled={!complete}
        onPress={async () => {
          setError('');
          if (camera) {
            setCamera(false);
            return;
          }
          try {
            if (permission?.granted || (await requestPermission()).granted)
              setCamera(true);
            else
              setError(
                'Camera permission is unavailable. Enter the handover code below.',
              );
          } catch {
            setError(
              'Could not open the camera. Enter the handover code below.',
            );
          }
        }}
      >
        {camera ? 'Close scanner' : 'Scan QR code'}
      </Button>
      {camera && complete && focused && (
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => void verify(data)}
          onMountError={() => {
            setCamera(false);
            setError(
              'Could not open the camera. Enter the handover code below.',
            );
          }}
        />
      )}
      <Field
        label="Handover code"
        value={code}
        onChangeText={setCode}
        autoCapitalize="none"
        autoCorrect={false}
        editable={complete}
      />
      <Button
        disabled={!complete || !code.trim()}
        onPress={() => void verify(code)}
      >
        Verify handover code
      </Button>
      {error ? (
        <AppText tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({ camera: { width: '100%', height: 280 } });
