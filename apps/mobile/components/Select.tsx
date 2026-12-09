import { View, Text, TouchableOpacity, StyleSheet, TextStyle, ViewStyle, Animated } from 'react-native';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';
import { ThemedView } from './ThemedView';
import { ThemedText } from './ThemedText';
import { useState, useRef, useEffect } from 'react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  style?: ViewStyle;
  minWidth?: number;
}

export function Select({
  value,
  onChange,
  options,
  label,
  placeholder,
  disabled = false,
  style,
  minWidth = 150,
}: SelectProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownHeight, setDropdownHeight] = useState(0);
  const dropdownAnim = useRef(new Animated.Value(0)).current;
  const dropdownContainerRef = useRef<View>(null);

  const selectedOption = options.find(o => o.value === value);
  const displayLabel = selectedOption?.label ?? placeholder ?? 'Select...';

  // Calculate dropdown height based on options
  useEffect(() => {
    if (showDropdown) {
      const height = Math.min(options.length * 52, 260);
      setDropdownHeight(height);
      Animated.timing(dropdownAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(dropdownAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => setDropdownHeight(0));
    }
  }, [showDropdown, options.length]);

  const handleOptionPress = (optionValue: string) => {
    onChange(optionValue);
    setShowDropdown(false);
  };

  const handleToggle = () => {
    if (!disabled) setShowDropdown(!showDropdown);
  };

  // Close dropdown when tapping outside - handled by the overlay
  const handleOverlayPress = () => setShowDropdown(false);

  return (
    <View style={[{ minWidth, position: 'relative' }, style]}>
      {label && (
        <View style={styles.label} accessibilityLiveRegion="polite">
          <ThemedText variant="secondary" style={styles.labelText}>
            {label}
          </ThemedText>
        </View>
      )}

      {/* Select button */}
      <TouchableOpacity
        style={[
          styles.select,
          {
            backgroundColor: colors.bg,
            borderColor: colors.border,
            borderBottomLeftRadius: showDropdown ? 0 : 8,
            borderBottomRightRadius: showDropdown ? 0 : 8,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
        onPress={handleToggle}
        activeOpacity={0.8}
        disabled={disabled}
      >
        <ThemedText style={[
          styles.selectText,
          { color: selectedOption ? colors.text : colors.textSecondary },
        ]}>
          {displayLabel}
        </ThemedText>
        <ThemedText style={[
          styles.chevron,
          { transform: [{ rotate: showDropdown ? '180deg' : '0deg' }] },
        ]} variant="secondary">▼</ThemedText>
      </TouchableOpacity>

      {/* Dropdown overlay - covers rest of screen to detect outside taps */}
      {showDropdown && (
        <TouchableOpacity
          style={styles.overlay}
          onPress={handleOverlayPress}
          activeOpacity={1}
          accessible={false}
        >
          {/* Dropdown container positioned below select */}
          <Animated.View
            ref={dropdownContainerRef}
            style={[
              styles.dropdownContainer,
              {
                height: dropdownHeight,
                opacity: dropdownAnim,
                transform: [{ translateY: dropdownAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-10, 0],
                })}],
              },
            ]}
          >
            {/* Render options directly without FlatList to avoid VirtualizedList warning */}
            {options.map((item, index) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.dropdownItem,
                  item.value === value && styles.dropdownItemSelected,
                  index === options.length - 1 && styles.dropdownItemLast,
                ]}
                onPress={() => handleOptionPress(item.value)}
                activeOpacity={0.7}
              >
                <ThemedText style={[
                  styles.dropdownItemText,
                  item.value === value && styles.dropdownItemTextSelected,
                ]}>
                  {item.label}
                </ThemedText>
                {item.value === value && (
                  <ThemedText style={styles.checkmark} variant="primary">✓</ThemedText>
                )}
                {index < options.length - 1 && <View style={styles.dropdownSeparator} />}
              </TouchableOpacity>
            ))}
          </Animated.View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 4 },
  labelText: { fontSize: 11, fontWeight: '600', color: '#999', textTransform: 'uppercase' },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
    minHeight: 44,
  },
  selectText: { fontSize: 16, flex: 1 },
  chevron: { fontSize: 12, marginLeft: 8 },

  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    pointerEvents: 'box-none',
  },
  dropdownContainer: {
    position: 'absolute',
    top: 46,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    overflow: 'hidden',
  },

  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  dropdownItemLast: {
    paddingBottom: 14,
  },
  dropdownItemSelected: {
    backgroundColor: '#eff6ff',
  },
  dropdownItemText: { fontSize: 16, color: '#1a1a1a' },
  dropdownItemTextSelected: { color: '#2563eb', fontWeight: '600' },
  checkmark: { fontSize: 18 },
  dropdownSeparator: { height: 1, backgroundColor: '#e0e0e0', marginHorizontal: 16 },
});