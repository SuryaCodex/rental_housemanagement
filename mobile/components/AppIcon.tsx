import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

type IconName =
  | string
  | {
      ios?: string;
      android?: string;
      web?: string;
    };

type AppIconProps = {
  name: IconName;
  size?: number;
  tintColor?: string;
  style?: StyleProp<TextStyle>;
  [key: string]: unknown;
};

// Cross-platform icon wrapper backed by MaterialIcons from
// @expo/vector-icons. Renders identically on web, Android, and iOS and
// avoids the runtime font loading problems of platform symbol libraries.
// The name prop still accepts the old { ios, android, web } shape so existing
// screens can keep their symbol names; the Material name is selected and
// normalized to the MaterialIcons naming scheme.
const NAME_ALIASES: Record<string, string> = {
  'building-2-fill': 'apartment',
  'checkmark-circle-fill': 'check-circle',
  'chevron-left': 'chevron-left',
  'chevron-right': 'chevron-right',
  'doc-fill': 'picture-as-pdf',
  'doc-richtext-fill': 'description',
  'doc-text-fill': 'description',
  'door-left-hand-open': 'meeting-room',
  'exclamationmark-triangle-fill': 'warning',
  'eye-fill': 'visibility',
  'eye-slash-fill': 'visibility-off',
  'house-fill': 'home',
  house: 'home',
  magnifyingglass: 'search',
  pencil: 'edit',
  'person-2': 'group',
  'person-2-fill': 'group',
  'person-fill': 'person',
  plus: 'add',
  'rectangle-portrait-and-arrow-right': 'logout',
  'tablecells-fill': 'table-view',
  'xmark-circle-fill': 'close',
};

function materialName(name: string): string {
  const normalized = name.replace(/_/g, '-');
  return NAME_ALIASES[normalized] ?? normalized;
}

export function AppIcon({
  name,
  size = 24,
  tintColor,
  style,
}: AppIconProps) {
  const rawName =
    typeof name === 'string'
      ? name
      : name.web ?? name.android ?? name.ios ?? 'help-outline';

  return (
    <MaterialIcons
      name={
        materialName(rawName) as ComponentProps<typeof MaterialIcons>['name']
      }
      size={size}
      color={tintColor ?? undefined}
      style={style}
    />
  );
}
