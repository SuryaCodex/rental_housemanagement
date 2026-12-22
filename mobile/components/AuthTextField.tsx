import { AppIcon as SymbolView } from '@/components/AppIcon';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import { Palette, Radius, Spacing } from '@/constants/theme';

type AuthTextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  isPassword?: boolean;
};

export function AuthTextField({
  label,
  error,
  isPassword = false,
  ...inputProps
}: AuthTextFieldProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, error ? styles.inputWrapError : null]}>
        <TextInput
          {...inputProps}
          secureTextEntry={hidden}
          placeholderTextColor={Palette.textMuted}
          style={styles.input}
          accessibilityLabel={label}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={styles.eyeButton}
          >
            <SymbolView
              name={{
                ios: hidden ? 'eye.fill' : 'eye.slash.fill',
                android: hidden ? 'visibility' : 'visibility_off',
                web: hidden ? 'visibility' : 'visibility_off',
              }}
              size={20}
              tintColor={Palette.textMuted}
            />
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.textPrimary,
    marginBottom: Spacing.sm,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Spacing.lg,
    minHeight: 52,
  },
  inputWrapError: {
    borderColor: Palette.danger,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Palette.textPrimary,
    paddingVertical: Spacing.md,
  },
  eyeButton: {
    paddingLeft: Spacing.sm,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: Spacing.xs,
    fontSize: 12,
    fontWeight: '500',
    color: Palette.danger,
  },
});
