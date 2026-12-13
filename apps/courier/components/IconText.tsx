import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import { Icon } from './Icon';

/** A drawn icon before a line of text — the icon is decoration, the words say it. */
export function IconText({
  icon,
  color,
  children,
  strong = false,
}: {
  icon: IconName;
  color: string;
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <View style={styles.line}>
      <View style={styles.lineIcon}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.lineText, strong && styles.lineStrong]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.space['2'] },
  lineIcon: { paddingTop: 1 },
  lineText: { flex: 1, fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  lineStrong: { fontWeight: '600', color: tokens.color.text.primary },
});
