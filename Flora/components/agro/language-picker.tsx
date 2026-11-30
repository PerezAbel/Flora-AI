import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, s } from './ui';
import { languageOptions, useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';

export function LanguagePicker() {
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();
  const { language, setLanguage, tr } = useLanguage();
  const selected = languageOptions.find(option => option.code === language) ?? languageOptions[0];
  return <View style={{ gap: 7 }}>
    <Text style={s.text}>{tr('Display Language')}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${tr('Display Language')}: ${selected.label}`}
      accessibilityState={{ expanded: open }} onPress={() => setOpen(value => !value)}
      style={[styles.row, { borderColor: colors.line, backgroundColor: colors.raised }]}>
      <Text style={s.text}>{selected.flag}  {selected.label}</Text>
      <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
    </Pressable>
    {open && <View style={{ gap: 4 }}>
      {languageOptions.map(option => <Pressable key={option.code} accessibilityRole="button"
        accessibilityLabel={option.label} accessibilityState={{ selected: option.code === language }}
        style={[styles.row, { borderColor: colors.line, backgroundColor: colors.card }]}
        onPress={() => { setLanguage(option.code); setOpen(false); }}>
        <Text style={s.text}>{option.flag}  {option.label}</Text>
        {option.code === language && <Icon name="checkmark" size={16} />}
      </Pressable>)}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  row: { minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
