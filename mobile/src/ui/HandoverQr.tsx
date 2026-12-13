import { useMemo } from 'react';
import { View } from 'react-native';
import qrcode from 'qrcode-generator';

export function HandoverQr({
  code,
  size = 246,
}: {
  code: string;
  size?: number;
}) {
  const qr = useMemo(() => {
    const matrix = qrcode(0, 'M');
    matrix.addData(code);
    matrix.make();
    return matrix;
  }, [code]);
  const count = qr.getModuleCount();
  const moduleSize = Math.floor(size / (count + 8));
  return (
    <View
      accessible
      accessibilityLabel="Order handover QR code"
      accessibilityRole="image"
      style={{ backgroundColor: 'white', padding: moduleSize * 4 }}
    >
      {Array.from({ length: count }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {Array.from({ length: count }, (_, column) => (
            <View
              key={column}
              style={{
                width: moduleSize,
                height: moduleSize,
                backgroundColor: qr.isDark(row, column) ? '#000' : '#fff',
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
