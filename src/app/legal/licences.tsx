import { Screen } from '@/components/layout/screen';
import { Header, Text } from '@/components/ui';
import { FONT_LICENSES } from '@/constants/font-licenses';

export default function LicencesScreen() {
  return (
    <Screen header={<Header title="Typeface licence" />}>
      <Text color="soft">
        Zoomies is set in Anek Latin by Ek Type, a type studio in Mumbai. It is free to use under
        this licence.
      </Text>
      {FONT_LICENSES.map((license) => (
        <Text key={license.name} variant="tiny" color="muted">
          {license.text}
        </Text>
      ))}
    </Screen>
  );
}
