import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../utils/theme';

/** Home screen entry point to guide discovery. */
export const GuideEntryCard = ({ onPress }: { onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.wrapper} accessibilityRole="button" accessibilityLabel="Find a local guide">
    <LinearGradient colors={['#2563EB', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <Ionicons name="compass" size={36} color="#FFFFFF" />
      <View style={styles.text}>
        <Text style={styles.title}>Visiting a new city?</Text>
        <Text style={styles.subtitle}>Request a verified local guide</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
    </LinearGradient>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  wrapper: { marginHorizontal: SPACING.lg, marginVertical: SPACING.sm, borderRadius: RADIUS.large, ...SHADOWS.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADIUS.large,
  },
  text: { flex: 1 },
  title: { color: '#FFFFFF', fontSize: TYPOGRAPHY.size.lg, fontWeight: TYPOGRAPHY.weight.bold },
  subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: TYPOGRAPHY.size.sm, marginTop: 2 },
});
